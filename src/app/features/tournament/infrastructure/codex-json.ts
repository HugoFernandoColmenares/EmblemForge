import { BYE_LABEL, PENDING_LABEL } from '@features/tournament/domain/tournament.data';
import type { Tournament, WinnerSide } from '@features/tournament/domain/tournament.interface';
import type { Bracket, DerivedMatch, Entrant, EntrantId, Side, Slot } from '@features/tournament/domain/bracket';
import { entrantId } from '@features/tournament/domain/bracket';
import { buildBracket } from '@features/tournament/domain/seeding';
import { derive, randomizeDecisions, setDecision } from '@features/tournament/domain/results';

export function createBracket(names: readonly string[], title: string, seed?: number): Bracket {
  return randomizeDecisions(buildBracket(names, title), seed);
}

export function bracketToTournament(bracket: Bracket): Tournament {
  const view = derive(bracket);
  return {
    titulo: view.title,
    rondas: view.rounds.map((round) => ({
      nombre: round.name,
      combates: round.matches.map((match) => ({
        id: match.id,
        izquierda: slotLabel(match.left, view.entrants),
        derecha: slotLabel(match.right, view.entrants),
        ganador: match.result.kind === 'pending' ? undefined : match.result.winner,
      })),
    })),
  };
}

export function tournamentToBracket(tournament: Tournament): Bracket {
  const first = tournament.rondas.find((round) => !round.esExhibicion) ?? tournament.rondas[0];
  if (!first || first.combates.length < 1 || !isPowerOfTwo(first.combates.length)) {
    throw new Error('La primera ronda debe tener un número de combates potencia de dos.');
  }
  const entrants: Entrant[] = [];
  const firstRound = first.combates.map((match) => ({
    left: slotFromName(match.izquierda, entrants),
    right: slotFromName(match.derecha, entrants),
  }));
  const slots = first.combates.length * 2;
  const roundCount = Math.round(Math.log2(slots));
  const official = tournament.rondas.filter((round) => !round.esExhibicion);
  const decisions = Array.from({ length: roundCount }, (_, round) =>
    Array.from({ length: slots / 2 ** (round + 1) }, (__, match) => readSide(official[round]?.combates[match])),
  );
  return {
    version: 1,
    title: tournament.titulo.trim().slice(0, 80) || 'Codex Duelli',
    entrants,
    firstRound,
    decisions,
  };
}

export function tournamentWithDecision(tournament: Tournament, round: number, match: number, side: WinnerSide): Tournament {
  return bracketToTournament(setDecision(tournamentToBracket(tournament), round, match, side));
}

export function tournamentRandomized(tournament: Tournament): Tournament {
  return bracketToTournament(randomizeDecisions(tournamentToBracket(tournament)));
}

function slotFromName(name: string, entrants: Entrant[]): Slot {
  if (name === BYE_LABEL) return { kind: 'bye' };
  if (!name || name === PENDING_LABEL) return { kind: 'pending', from: { round: 0, match: entrants.length } };
  const id = entrantId(entrants.length);
  entrants.push({ id, name });
  return { kind: 'entrant', entrantId: id };
}

function isPowerOfTwo(value: number): boolean {
  return value > 0 && (value & (value - 1)) === 0;
}

function slotLabel(slot: Slot, entrants: readonly { id: EntrantId; name: string }[]): string {
  if (slot.kind === 'bye') return BYE_LABEL;
  if (slot.kind === 'pending') return PENDING_LABEL;
  return entrants.find((entrant) => entrant.id === slot.entrantId)?.name ?? PENDING_LABEL;
}

function readSide(match: { izquierda?: string; derecha?: string; ganador?: string } | undefined): Side | null {
  if (!match?.ganador) return null;
  if (match.ganador === 'izquierda' || match.ganador === 'derecha') return match.ganador;
  if (match.ganador === match.izquierda) return 'izquierda';
  if (match.ganador === match.derecha) return 'derecha';
  return null;
}

export function isWalkover(match: DerivedMatch): boolean {
  return match.result.kind === 'walkover';
}
