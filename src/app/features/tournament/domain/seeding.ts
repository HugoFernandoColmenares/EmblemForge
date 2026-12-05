import { MAX_ENTRANTS, MAX_TITLE_LENGTH, entrantId, type Bracket, type Entrant, type Slot, type StoredMatch } from './bracket';

const ROUND_NAMES: Record<number, string> = {
  1: 'Final',
  2: 'Semifinales',
  4: 'Cuartos de Final',
  8: 'Octavos de Final',
  16: 'Dieciseisavos',
};

export function roundName(matchCount: number, roundNumber: number): string {
  return ROUND_NAMES[matchCount] ?? `Ronda ${roundNumber}`;
}

/** Standard bracket positions: 1 vs N, then the fold that keeps top seeds apart. */
export function seedOrder(size: number): readonly number[] {
  let positions = [1];
  while (positions.length < size) {
    const next: number[] = [];
    const sum = positions.length * 2 + 1;
    for (const position of positions) next.push(position, sum - position);
    positions = next;
  }
  return positions;
}

export function buildBracket(names: readonly string[], title: string): Bracket {
  const clean = names.map((name) => name.trim()).filter(Boolean);
  if (clean.length < 2) {
    throw new Error('Se necesitan al menos 2 participantes para celebrar el torneo.');
  }
  if (clean.length > MAX_ENTRANTS) {
    throw new Error(`El cuadro admite como máximo ${MAX_ENTRANTS} combatientes.`);
  }

  const slots = nextPowerOfTwo(clean.length);
  const entrants: Entrant[] = clean.map((name, index) => ({ id: entrantId(index), name }));
  const placed: Slot[] = seedOrder(slots).map((seedNumber) => {
    const entrant = entrants[seedNumber - 1];
    return entrant ? { kind: 'entrant', entrantId: entrant.id } : { kind: 'bye' };
  });
  const firstRound: StoredMatch[] = [];
  for (let index = 0; index < placed.length; index += 2) {
    firstRound.push({
      left: placed[index] ?? { kind: 'bye' },
      right: placed[index + 1] ?? { kind: 'bye' },
    });
  }

  const rounds = Math.round(Math.log2(slots));
  return {
    version: 1,
    title: (title.trim() || 'Codex Duelli').slice(0, MAX_TITLE_LENGTH),
    entrants,
    firstRound,
    decisions: Array.from({ length: rounds }, (_, round) =>
      Array.from({ length: slots / 2 ** (round + 1) }, () => null),
    ),
  };
}

function nextPowerOfTwo(count: number): number {
  let size = 1;
  while (size < count) size *= 2;
  return Math.max(2, size);
}
