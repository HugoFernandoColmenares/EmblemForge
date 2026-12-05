import type { ForgeAspect, ForgeFontFamily, ForgeProject, ForgeTemplate, ForgeTextAnimation, ForgeTextPosition, ForgeTheme } from '@core/interfaces/forge.interface';
import type { OverlayBackdrop, OverlayThemeId } from '@core/interfaces/overlay.interface';

const TEMPLATES: readonly ForgeTemplate[] = ['armagedon', 'orbita', 'forja', 'espectral', 'carga'];
const THEMES: readonly ForgeTheme[] = ['obsidian', 'arena', 'mystic'];
const ASPECTS: readonly ForgeAspect[] = ['16:9', '1:1', '9:16'];
const ANIMATIONS: readonly ForgeTextAnimation[] = ['slam', 'fire', 'rise', 'slideLeft', 'slideRight'];
const FONTS: readonly ForgeFontFamily[] = ['Cinzel', 'Bebas Neue', 'Montserrat'];
const POSITIONS: readonly ForgeTextPosition[] = ['bottom', 'top', 'center'];
const OVERLAY_THEMES: readonly OverlayThemeId[] = ['arcade', 'kof', 'cyber', 'fiore', 'sepia'];
const BACKDROPS: readonly OverlayBackdrop[] = ['checker', 'dark', 'parchment', 'chroma', 'clear'];

export function asForgeTheme(value: string, current: ForgeTheme): ForgeTheme {
  return includes(THEMES, value) ? value : current;
}
export function asForgeAspect(value: string, current: ForgeAspect): ForgeAspect {
  return includes(ASPECTS, value) ? value : current;
}
export function asForgeAnimation(value: string, current: ForgeTextAnimation): ForgeTextAnimation {
  return includes(ANIMATIONS, value) ? value : current;
}
export function asForgeFont(value: string, current: ForgeFontFamily): ForgeFontFamily {
  return includes(FONTS, value) ? value : current;
}
export function asForgePosition(value: string, current: ForgeTextPosition): ForgeTextPosition {
  return includes(POSITIONS, value) ? value : current;
}
export function asOverlayTheme(value: string, current: OverlayThemeId): OverlayThemeId {
  return includes(OVERLAY_THEMES, value) ? value : current;
}
export function asOverlayBackdrop(value: string, current: OverlayBackdrop): OverlayBackdrop {
  return includes(BACKDROPS, value) ? value : current;
}

export function isForgeProject(value: unknown): value is ForgeProject {
  if (!isRecord(value) || !includes(TEMPLATES, value['template'])) return false;
  return typeof value['duration'] === 'number' && isRecord(value['title']) && isRecord(value['subtitle']);
}

function includes<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && options.some((option) => option === value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
