import { randomizeSpecial, settle, withSide, buildSpecialCuadro } from '@features/tournament/domain/formats';
import type { CuadroFormato, Tournament, TournamentMatch, WinnerSide } from '@features/tournament/domain/tournament.interface';
import {
  bracketToTournament,
  createBracket,
  tournamentRandomized,
  tournamentToBracket,
  tournamentWithDecision,
} from '@features/tournament/infrastructure/codex-json';

export function toRoman(num: number): string {
  const map: readonly (readonly [number, string])[] = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let remaining = num;
  let out = '';
  for (const [val, sym] of map) {
    while (remaining >= val) {
      out += sym;
      remaining -= val;
    }
  }
  return out || 'I';
}

export function resolveMatchWinnerSide(match: TournamentMatch | undefined): WinnerSide | null {
  if (!match?.ganador) return null;
  const winner = match.ganador.trim().toLowerCase();
  if (winner === 'izquierda') return 'izquierda';
  if (winner === 'derecha') return 'derecha';
  if (match.ganador === match.izquierda) return 'izquierda';
  if (match.ganador === match.derecha) return 'derecha';
  return null;
}

export function resolveMatchWinnerName(match: TournamentMatch | undefined): string | null {
  const side = resolveMatchWinnerSide(match);
  if (!match || !side) return null;
  return side === 'izquierda' ? match.izquierda : match.derecha;
}

export function buildTournamentFromParticipants(participants: readonly string[], title = 'Torneo de la Espada Larga', seed?: number): Tournament {
  return bracketToTournament(createBracket(participants, title, seed));
}

export const DEFAULT_BRACKET_SEED = 20261203;

export function buildFromText(raw: string, title: string, seed?: number, formato: CuadroFormato = 'eliminacion'): Tournament {
  if (formato === 'doble' || formato === 'grupos') return buildSpecialCuadro(raw.split('\n'), title, formato);
  return { ...buildTournamentFromParticipants(raw.split('\n'), title, seed), formato: 'eliminacion' };
}

export function propagateWinners(tournament: Tournament): Tournament {
  return bracketToTournament(tournamentToBracket(tournament));
}

export function randomizeWinners(tournament: Tournament): Tournament {
  if (isSpecial(tournament)) return randomizeSpecial(tournament);
  return tournamentRandomized(tournament);
}

export function assignWinner(
  tournament: Tournament,
  roundIdx: number,
  matchIdx: number,
  side: WinnerSide,
): Tournament {
  if (isSpecial(tournament)) return withSide(tournament, roundIdx, matchIdx, side);
  return tournamentWithDecision(tournament, roundIdx, matchIdx, side);
}

function isSpecial(tournament: Tournament): boolean {
  return tournament.formato === 'doble' || tournament.formato === 'grupos';
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

export function validateTournamentJson(data: unknown): Tournament {
  if (typeof data !== 'object' || data === null) {
    throw new Error('El JSON debe ser un objeto válido.');
  }
  const record = data as Record<string, unknown>;
  if (!Array.isArray(record['rondas']) || record['rondas'].length === 0) {
    throw new Error('El JSON debe contener un arreglo "rondas" con al menos una ronda.');
  }

  const rondas = record['rondas'].map((roundValue, roundIndex) => {
    if (typeof roundValue !== 'object' || roundValue === null) {
      throw new Error(`La ronda ${roundIndex + 1} no es un objeto.`);
    }
    const round = roundValue as Record<string, unknown>;
    if (!Array.isArray(round['combates']) || round['combates'].length === 0) {
      throw new Error(`La ronda ${roundIndex + 1} debe tener un arreglo "combates".`);
    }
    const combates = round['combates'].map((matchValue, matchIndex) => {
      if (typeof matchValue !== 'object' || matchValue === null) {
        throw new Error(`Combate ${matchIndex + 1} de la ronda ${roundIndex + 1} no es válido.`);
      }
      const match = matchValue as Record<string, unknown>;
      if (typeof match['izquierda'] !== 'string' || typeof match['derecha'] !== 'string') {
        throw new Error(`Combate ${matchIndex + 1} de la ronda ${roundIndex + 1} requiere "izquierda" y "derecha".`);
      }
      return {
        id: readString(match['id']),
        izquierda: match['izquierda'],
        derecha: match['derecha'],
        ganador: readString(match['ganador']),
        esExhibicion: Boolean(match['esExhibicion']),
      };
    });
    return {
      nombre: readString(round['nombre']) ?? `Ronda ${roundIndex + 1}`,
      esExhibicion: Boolean(round['esExhibicion']),
      combates,
    };
  });

  const formato = readFormato(record['formato']);
  const parsed: Tournament = {
    titulo: readString(record['titulo']) ?? 'Codex Duelli',
    ...(formato ? { formato } : {}),
    rondas,
  };
  if (formato === 'doble' || formato === 'grupos') return settle(parsed);
  return bracketToTournament(tournamentToBracket(parsed));
}

function readFormato(value: unknown): CuadroFormato | undefined {
  return value === 'eliminacion' || value === 'doble' || value === 'grupos' ? value : undefined;
}
