import type { OverlayBackdrop, OverlayState, OverlayThemeId } from '@features/overlay/domain/overlay.interface';

const THEMES: readonly OverlayThemeId[] = ['arcade', 'kof', 'cyber', 'fiore', 'sepia'];
const BACKDROPS: readonly OverlayBackdrop[] = ['checker', 'dark', 'parchment', 'chroma', 'clear'];

export function asOverlayTheme(value: string, current: OverlayThemeId): OverlayThemeId {
  return includes(THEMES, value) ? value : current;
}

export function asOverlayBackdrop(value: string, current: OverlayBackdrop): OverlayBackdrop {
  return includes(BACKDROPS, value) ? value : current;
}

export function isOverlayState(value: unknown): value is OverlayState {
  return typeof value === 'object' && value !== null && typeof (value as OverlayState).p1Name === 'string';
}

function includes<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && options.some((option) => option === value);
}
