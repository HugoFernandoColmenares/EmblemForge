import type { TournamentMatch, TournamentRound } from '@features/tournament/domain/tournament.interface';

export interface NameBannerOptions {
  readonly bg?: string;
  readonly border?: string;
  readonly textColor?: string;
  readonly accent?: string;
  readonly alpha?: number;
  readonly scale?: number;
  readonly fontWeight?: string;
}

export interface BracketHighlight {
  readonly roundIdx?: number;
  readonly matchIdx?: number;
  readonly advanceProgress?: number;
  readonly revealedUpToRound?: number;
  readonly completedRound?: number;
  readonly completedMatch?: number;
  readonly showAll?: boolean;
}

export interface BracketNode {
  readonly x: number;
  readonly y: number;
  readonly boxW: number;
  readonly boxH: number;
}

export interface BracketSlot extends BracketNode {
  readonly match: TournamentMatch;
  readonly originalIdx: number;
}

export interface IndexedRound {
  readonly round: TournamentRound;
  readonly index: number;
}
