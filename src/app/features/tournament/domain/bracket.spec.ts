import { describe, expect, it } from 'vitest';
import { derive, randomizeDecisions, setDecision, winnerEntrant } from './results';
import { buildBracket, seedOrder } from './seeding';

function decided(names: readonly string[], seed = 7) {
  return randomizeDecisions(buildBracket(names, 'Prueba'), seed);
}

describe('bracket seeding', () => {
  it('folds seeds so 1 meets the last seed', () => {
    expect(seedOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
  });

  it('keeps every entrant once and never pairs bye against bye', () => {
    for (let count = 2; count <= 64; count++) {
      const names = Array.from({ length: count }, (_, index) => `F${index}`);
      const view = derive(buildBracket(names, 'Torneo'));
      const first = view.rounds[0]?.matches ?? [];
      const seen = new Set<string>();
      for (const match of first) {
        expect(match.left.kind === 'bye' && match.right.kind === 'bye').toBe(false);
        for (const slot of [match.left, match.right]) {
          if (slot.kind === 'entrant') {
            expect(seen.has(slot.entrantId)).toBe(false);
            seen.add(slot.entrantId);
          }
        }
      }
      expect(seen.size).toBe(count);
    }
  });

  it('crowns exactly one champion and keeps the other half when a result changes', () => {
    const names = ['Ada', 'Bea', 'Ciro', 'Dina', 'Eva', 'Fede', 'Gia', 'Hugo'];
    const bracket = decided(names, 11);
    const before = derive(bracket);
    const final = before.rounds.at(-1)?.matches[0];
    expect(final?.result.kind).not.toBe('pending');
    expect(winnerEntrant(final!, before.entrants)).toBeTruthy();

    const flipped = setDecision(bracket, 0, 0, before.rounds[0]?.matches[0]?.result.kind === 'walkover'
      ? 'izquierda'
      : (before.rounds[0]?.matches[0]?.result.kind === 'decided' && before.rounds[0]?.matches[0]?.result.winner === 'izquierda' ? 'derecha' : 'izquierda'));
    const after = derive(flipped);
    expect(after.rounds[0]?.matches[1]).toEqual(before.rounds[0]?.matches[1]);
    const otherSemi = after.rounds[1]?.matches[1];
    const otherSemiBefore = before.rounds[1]?.matches[1];
    expect(otherSemi?.left).toEqual(otherSemiBefore?.left);
    expect(otherSemi?.right).toEqual(otherSemiBefore?.right);
  });

  it('propagates duplicate names by entrant id', () => {
    const bracket = setDecision(buildBracket(['Luis', 'Ana', 'Luis', 'Bo'], 'Dobles'), 0, 0, 'izquierda');
    const view = derive(bracket);
    const first = view.rounds[0]?.matches[0];
    const advanced = view.rounds[1]?.matches[0]?.left;
    expect(first?.left.kind).toBe('entrant');
    expect(advanced?.kind).toBe('entrant');
    if (first?.left.kind === 'entrant' && advanced?.kind === 'entrant') {
      expect(advanced.entrantId).toBe(first.left.entrantId);
    }
  });
});
