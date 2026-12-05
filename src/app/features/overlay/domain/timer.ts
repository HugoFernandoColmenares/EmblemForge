export interface TimerSnapshot {
  readonly timerRemainingMs: number;
  readonly timerRunning: boolean;
  readonly timerStartedAt: number | null;
}

export function timerRemaining(timer: TimerSnapshot, now: number): number {
  if (!timer.timerRunning || timer.timerStartedAt == null) return Math.max(0, timer.timerRemainingMs);
  return Math.max(0, timer.timerRemainingMs - (now - timer.timerStartedAt));
}

export function timerLabel(milliseconds: number): string {
  const total = Math.ceil(Math.max(0, milliseconds) / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
