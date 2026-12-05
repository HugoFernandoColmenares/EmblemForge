import type { Bracket, DerivedBracket, DerivedMatch, DerivedRound, EntrantId, MatchResult, Side, Slot } from './bracket';
import { roundName } from './seeding';

export function derive(bracket: Bracket): DerivedBracket {
  const rounds: DerivedRound[] = [];
  for (let round = 0; round < bracket.decisions.length; round++) {
    const matches = round === 0 ? firstRoundMatches(bracket) : nextRoundMatches(bracket, rounds[round - 1], round);
    rounds.push({ name: roundName(matches.length, round + 1), matches });
  }
  return { title: bracket.title, entrants: bracket.entrants, rounds };
}

export function setDecision(bracket: Bracket, round: number, match: number, side: Side): Bracket {
  const view = derive(bracket);
  const current = view.rounds[round]?.matches[match];
  if (!current || current.left.kind !== 'entrant' || current.right.kind !== 'entrant') return bracket;
  return {
    ...bracket,
    decisions: bracket.decisions.map((row, rowIndex) =>
      rowIndex === round ? row.map((decision, index) => (index === match ? side : decision)) : row,
    ),
  };
}

export function randomizeDecisions(bracket: Bracket, seed?: number): Bracket {
  const random = seed === undefined ? Math.random : mulberry32(seed);
  let current = bracket;
  for (let round = 0; round < bracket.decisions.length; round++) {
    const matches = derive(current).rounds[round]?.matches ?? [];
    const row = matches.map((match) => {
      if (match.left.kind !== 'entrant' || match.right.kind !== 'entrant') return null;
      return random() < 0.5 ? 'izquierda' as const : 'derecha' as const;
    });
    current = {
      ...current,
      decisions: current.decisions.map((existing, index) => (index === round ? row : existing)),
    };
  }
  return current;
}

export function winnerEntrant(match: DerivedMatch, entrants: readonly { id: EntrantId }[]): EntrantId | null {
  if (match.result.kind === 'pending') return null;
  const slot = match.result.winner === 'izquierda' ? match.left : match.right;
  if (slot.kind !== 'entrant') return null;
  return entrants.some((entrant) => entrant.id === slot.entrantId) ? slot.entrantId : null;
}

function firstRoundMatches(bracket: Bracket): DerivedMatch[] {
  return bracket.firstRound.map((match, index) => ({
    id: `R1-C${index + 1}`,
    left: match.left,
    right: match.right,
    result: resultFor(match.left, match.right, bracket.decisions[0]?.[index] ?? null),
  }));
}

function nextRoundMatches(bracket: Bracket, previous: DerivedRound | undefined, round: number): DerivedMatch[] {
  const count = bracket.decisions[round]?.length ?? 0;
  return Array.from({ length: count }, (_, index) => {
    const left = slotFrom(previous?.matches[index * 2], round - 1, index * 2);
    const right = slotFrom(previous?.matches[index * 2 + 1], round - 1, index * 2 + 1);
    return {
      id: `R${round + 1}-C${index + 1}`,
      left,
      right,
      result: resultFor(left, right, bracket.decisions[round]?.[index] ?? null),
    };
  });
}

function slotFrom(match: DerivedMatch | undefined, round: number, matchIndex: number): Slot {
  if (!match || match.result.kind === 'pending') return { kind: 'pending', from: { round, match: matchIndex } };
  const slot = match.result.winner === 'izquierda' ? match.left : match.right;
  return slot.kind === 'entrant' ? slot : { kind: 'pending', from: { round, match: matchIndex } };
}

function resultFor(left: Slot, right: Slot, decision: Side | null): MatchResult {
  if (left.kind === 'bye' && right.kind === 'entrant') return { kind: 'walkover', winner: 'derecha' };
  if (right.kind === 'bye' && left.kind === 'entrant') return { kind: 'walkover', winner: 'izquierda' };
  if (left.kind === 'entrant' && right.kind === 'entrant' && decision) return { kind: 'decided', winner: decision };
  return { kind: 'pending' };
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
