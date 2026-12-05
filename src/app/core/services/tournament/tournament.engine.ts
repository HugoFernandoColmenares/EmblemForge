import { BYE_LABEL, PENDING_LABEL } from '@core/data/tournament.data';
import type { Tournament, TournamentMatch, WinnerSide } from '@core/interfaces/tournament.interface';

const ROUND_NAMES: Record<number, string> = {
  1: 'Final',
  2: 'Semifinales',
  4: 'Cuartos de Final',
  8: 'Octavos de Final',
  16: 'Dieciseisavos',
};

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

function nextPowerOfTwo(count: number): number {
  let size = 1;
  while (size < count) size *= 2;
  return Math.max(2, size);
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

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let next = Math.imul(state ^ (state >>> 15), 1 | state);
    next ^= next + Math.imul(next ^ (next >>> 7), 61 | next);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function pickSide(left: string, right: string, random = Math.random): WinnerSide {
  if (left === BYE_LABEL && right !== BYE_LABEL) return 'derecha';
  if (right === BYE_LABEL && left !== BYE_LABEL) return 'izquierda';
  return random() < 0.5 ? 'izquierda' : 'derecha';
}

export function buildTournamentFromParticipants(
  participants: readonly string[],
  title = 'Torneo de la Espada Larga',
  seed?: number,
): Tournament {
  const clean = participants.map((name) => name.trim()).filter(Boolean);
  if (clean.length < 2) {
    throw new Error('Se necesitan al menos 2 participantes para celebrar el torneo.');
  }

  const slots = nextPowerOfTwo(clean.length);
  const seeded = [...clean];
  while (seeded.length < slots) seeded.push(BYE_LABEL);
  const random = seed === undefined ? Math.random : mulberry32(seed);

  const totalRounds = Math.log2(slots);
  const rondas: Tournament['rondas'] = [];
  const firstMatches: TournamentMatch[] = [];

  for (let index = 0; index < slots; index += 2) {
    const left = seeded[index] ?? BYE_LABEL;
    const right = seeded[index + 1] ?? BYE_LABEL;
    firstMatches.push({
      id: `R1-C${index / 2 + 1}`,
      izquierda: left,
      derecha: right,
      ganador: pickSide(left, right, random),
    });
  }

  rondas.push({
    nombre: ROUND_NAMES[firstMatches.length] ?? 'Ronda I',
    combates: firstMatches,
  });

  for (let round = 2; round <= totalRounds; round++) {
    const previous = rondas[round - 2]?.combates ?? [];
    const roundMatches: TournamentMatch[] = [];
    for (let index = 0; index < previous.length; index += 2) {
      const left = resolveMatchWinnerName(previous[index]) ?? PENDING_LABEL;
      const right = resolveMatchWinnerName(previous[index + 1]) ?? PENDING_LABEL;
      roundMatches.push({
        id: `R${round}-C${index / 2 + 1}`,
        izquierda: left,
        derecha: right,
        ganador: pickSide(left, right, random),
      });
    }
    rondas.push({
      nombre: ROUND_NAMES[roundMatches.length] ?? `Ronda ${toRoman(round)}`,
      combates: roundMatches,
    });
  }

  return { titulo: title.trim() || 'Codex Duelli', rondas };
}

export const DEFAULT_BRACKET_SEED = 20261203;

export function buildFromText(raw: string, title: string, seed?: number): Tournament {
  return buildTournamentFromParticipants(raw.split('\n'), title, seed);
}

export function propagateWinners(tournament: Tournament): Tournament {
  const clone = structuredClone(tournament);
  for (let round = 0; round < clone.rondas.length - 1; round++) {
    const current = clone.rondas[round]?.combates ?? [];
    const next = clone.rondas[round + 1]?.combates ?? [];
    for (let index = 0; index < next.length; index++) {
      const match = next[index];
      if (!match) continue;
      const left = current[index * 2];
      const right = current[index * 2 + 1];
      if (left) match.izquierda = resolveMatchWinnerName(left) ?? PENDING_LABEL;
      if (right) match.derecha = resolveMatchWinnerName(right) ?? PENDING_LABEL;
      if (!resolveMatchWinnerSide(match)) match.ganador = 'izquierda';
    }
  }
  return clone;
}

export function randomizeWinners(tournament: Tournament): Tournament {
  const clone = structuredClone(tournament);
  for (let round = 0; round < clone.rondas.length; round++) {
    const matches = clone.rondas[round]?.combates ?? [];
    if (round > 0) {
      const previous = clone.rondas[round - 1]?.combates ?? [];
      for (let index = 0; index < matches.length; index++) {
        const match = matches[index];
        if (!match) continue;
        match.izquierda = resolveMatchWinnerName(previous[index * 2]) ?? PENDING_LABEL;
        match.derecha = resolveMatchWinnerName(previous[index * 2 + 1]) ?? PENDING_LABEL;
      }
    }
    for (const match of matches) {
      match.ganador = pickSide(match.izquierda, match.derecha);
    }
  }
  return clone;
}

export function assignWinner(
  tournament: Tournament,
  roundIdx: number,
  matchIdx: number,
  side: WinnerSide,
): Tournament {
  const clone = structuredClone(tournament);
  const round = clone.rondas[roundIdx];
  const match = round?.combates[matchIdx];
  if (!round || !match) return clone;

  const oldWinner = resolveMatchWinnerName(match);
  match.ganador = side;
  const newWinner = side === 'izquierda' ? match.izquierda : match.derecha;
  if (!round.esExhibicion && oldWinner && oldWinner !== newWinner) {
    for (let index = roundIdx + 1; index < clone.rondas.length; index++) {
      const nextRound = clone.rondas[index];
      if (!nextRound || nextRound.esExhibicion) continue;
      for (const nextMatch of nextRound.combates) {
        if (nextMatch.izquierda === oldWinner) nextMatch.izquierda = newWinner;
        if (nextMatch.derecha === oldWinner) nextMatch.derecha = newWinner;
      }
    }
  }
  return clone;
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

  return {
    titulo: readString(record['titulo']) ?? 'Codex Duelli',
    rondas,
  };
}
