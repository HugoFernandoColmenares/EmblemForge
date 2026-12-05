export type EntrantId = string & { readonly __brand: 'EntrantId' };

export type Side = 'izquierda' | 'derecha';

export interface MatchRef {
  readonly round: number;
  readonly match: number;
}

export type Slot =
  | { readonly kind: 'entrant'; readonly entrantId: EntrantId }
  | { readonly kind: 'bye' }
  | { readonly kind: 'pending'; readonly from: MatchRef };

export type MatchResult =
  | { readonly kind: 'pending' }
  | { readonly kind: 'decided'; readonly winner: Side }
  | { readonly kind: 'walkover'; readonly winner: Side };

export interface Entrant {
  readonly id: EntrantId;
  readonly name: string;
}

export interface StoredMatch {
  readonly left: Slot;
  readonly right: Slot;
}

export interface Bracket {
  readonly version: 1;
  readonly title: string;
  readonly entrants: readonly Entrant[];
  readonly firstRound: readonly StoredMatch[];
  readonly decisions: readonly (readonly (Side | null)[])[];
}

export interface DerivedMatch {
  readonly id: string;
  readonly left: Slot;
  readonly right: Slot;
  readonly result: MatchResult;
}

export interface DerivedRound {
  readonly name: string;
  readonly matches: readonly DerivedMatch[];
}

export interface DerivedBracket {
  readonly title: string;
  readonly entrants: readonly Entrant[];
  readonly rounds: readonly DerivedRound[];
}

export const MAX_ENTRANTS = 64;
export const MAX_TITLE_LENGTH = 80;

export function entrantId(index: number): EntrantId {
  return `e${index + 1}` as EntrantId;
}
