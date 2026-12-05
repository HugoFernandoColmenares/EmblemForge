import type { CodexTimeline } from '@features/tournament/domain/codex.interface';
import type { Tournament } from '@features/tournament/domain/tournament.interface';

export type ParchmentRenderer = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  tournament: Tournament,
  timeline: CodexTimeline,
  time: number,
) => string;
