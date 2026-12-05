import { Injectable, computed, effect, signal } from '@angular/core';
import { DEFAULT_OVERLAY, OVERLAY_THEMES } from '@features/overlay/domain/overlay.data';
import type { OverlayPlayer, OverlayState, OverlayStyle, OverlayThemeId, Scoreboard } from '@features/overlay/domain/overlay.interface';
import { isOverlayState } from '@features/overlay/domain/guards';
import { timerRemaining } from '@features/overlay/domain/timer';
import { loadVersioned, saveVersioned } from '@core/services/local-store';

const OVERLAY_KEY = 'emblemforge.overlay';
export const OVERLAY_CHANNEL = 'emblemforge-overlay';
const NAME_LIMIT = 32;

@Injectable()
export class OverlayStore {
  readonly state = signal<OverlayState>(
    loadVersioned(OVERLAY_KEY, 1, (data) => (isOverlayState(data)
      ? { ...DEFAULT_OVERLAY, ...data, controlsHidden: false, timerRunning: false, timerStartedAt: null }
      : null)) ?? DEFAULT_OVERLAY,
  );
  readonly scoreboard = computed<Scoreboard>(() => {
    const current = this.state();
    return {
      p1Name: current.p1Name,
      p2Name: current.p2Name,
      p1Points: current.p1Points,
      p2Points: current.p2Points,
      p1Health: current.p1Health,
      p2Health: current.p2Health,
      centerMain: current.centerMain,
      roundText: current.roundText,
      showHealth: current.showHealth,
      pointsToWin: current.pointsToWin,
    };
  });
  readonly notice = signal('');
  private readonly channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(OVERLAY_CHANNEL);

  constructor() {
    effect((onCleanup) => {
      const current = this.state();
      this.channel?.postMessage(current);
      const timer = globalThis.setTimeout(() => saveVersioned(OVERLAY_KEY, 1, current), 200);
      onCleanup(() => globalThis.clearTimeout(timer));
    });
  }

  patch(partial: Partial<OverlayState>): void {
    this.state.update((current) => ({
      ...current,
      ...partial,
      p1Name: (partial.p1Name ?? current.p1Name).slice(0, NAME_LIMIT),
      p2Name: (partial.p2Name ?? current.p2Name).slice(0, NAME_LIMIT),
    }));
  }

  setStyle(style: OverlayStyle): void {
    const theme = OVERLAY_THEMES.find((item) => item.id === (style === 'manuscript' ? 'fiore' : 'arcade')) ?? OVERLAY_THEMES[0];
    this.patch({
      visualStyle: style,
      theme: theme.id,
      p1Color: theme.palette.p1,
      p2Color: theme.palette.p2,
      goldColor: theme.palette.gold,
      barStart: theme.palette.barStart,
      barEnd: theme.palette.barEnd,
    });
  }

  setTheme(themeId: OverlayThemeId): void {
    const theme = OVERLAY_THEMES.find((item) => item.id === themeId);
    if (!theme) return;
    this.patch({
      theme: theme.id,
      p1Color: theme.palette.p1,
      p2Color: theme.palette.p2,
      goldColor: theme.palette.gold,
      barStart: theme.palette.barStart,
      barEnd: theme.palette.barEnd,
    });
  }

  bump(player: OverlayPlayer, direction: 1 | -1): void {
    const current = this.state();
    const step = current.doubles ? 2 : 1;
    const key = player === 'p1' ? 'p1Points' : 'p2Points';
    const next = Math.max(0, Math.min(current.pointsToWin, current[key] + direction * step));
    this.patch({ [key]: next });
  }

  setPoints(player: OverlayPlayer, value: number): void {
    const key = player === 'p1' ? 'p1Points' : 'p2Points';
    const current = this.state()[key];
    this.patch({ [key]: current === value ? Math.max(0, value - 1) : value });
  }

  swapFighters(): void {
    const current = this.state();
    this.patch({
      p1Name: current.p2Name,
      p2Name: current.p1Name,
      p1Points: current.p2Points,
      p2Points: current.p1Points,
      p1Health: current.p2Health,
      p2Health: current.p1Health,
    });
  }

  hideControls(): void {
    this.patch({ controlsHidden: true });
  }

  showControls(): void {
    this.patch({ controlsHidden: false });
  }

  toggleTimer(now = Date.now()): void {
    const current = this.state();
    if (current.timerRunning) {
      this.patch({ timerRunning: false, timerStartedAt: null, timerRemainingMs: timerRemaining(current, now) });
      return;
    }
    const remaining = current.timerRemainingMs > 0 ? current.timerRemainingMs : current.timerBudgetMs;
    this.patch({ timerRemainingMs: remaining, timerRunning: true, timerStartedAt: now });
  }

  resetTimer(minutes?: number): void {
    const budget = minutes == null ? this.state().timerBudgetMs : Math.min(30, Math.max(1, minutes)) * 60_000;
    this.patch({ timerBudgetMs: budget, timerRemainingMs: budget, timerRunning: false, timerStartedAt: null });
  }

  haltTimer(): void {
    this.patch({ timerRunning: false, timerStartedAt: null, timerRemainingMs: 0 });
  }
}
