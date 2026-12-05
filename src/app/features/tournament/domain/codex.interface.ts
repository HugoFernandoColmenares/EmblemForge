import type { TournamentMatch } from '@features/tournament/domain/tournament.interface';

export type CodexSegmentType = 'roll' | 'title' | 'intro' | 'clash' | 'winner' | 'advance' | 'finale';

export interface CodexSegment {
  readonly type: CodexSegmentType;
  readonly label: string;
  readonly start: number;
  readonly end: number;
  readonly roundIdx?: number;
  readonly matchIdx?: number;
  readonly roundName?: string;
  readonly match?: TournamentMatch;
  readonly exhibition?: boolean;
  readonly champion?: string;
  readonly nameIndex?: number;
}

export interface CodexTimeline {
  readonly segments: readonly CodexSegment[];
  readonly totalDuration: number;
}

export interface CodexPlaybackSnapshot {
  readonly time: number;
  readonly duration: number;
  readonly playing: boolean;
  readonly exporting: boolean;
  readonly progress: number;
  readonly message: string;
  readonly label: string;
}

export type CodexGifScale = '0.5' | '0.6667' | '1';
