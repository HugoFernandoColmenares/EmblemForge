export type ForgeTemplate = 'armagedon' | 'orbita' | 'forja' | 'espectral' | 'carga';
export type ForgeAspect = '16:9' | '1:1' | '9:16';
export type ForgeTheme = 'obsidian' | 'arena' | 'mystic';
export type ForgeTextAnimation = 'slam' | 'fire' | 'rise' | 'slideLeft' | 'slideRight';
export type ForgeTextPosition = 'bottom' | 'top' | 'center';
export type ForgeFontFamily = 'Cinzel' | 'Bebas Neue' | 'Montserrat';

export interface ForgeTextCue {
  readonly text: string;
  readonly start: number;
  readonly end: number;
  readonly color: string;
  readonly anim: ForgeTextAnimation;
}

export interface ForgeTitleCue extends ForgeTextCue {
  readonly font: ForgeFontFamily;
}

export interface ForgeProject {
  readonly template: ForgeTemplate;
  readonly duration: number;
  readonly aspect: ForgeAspect;
  readonly depth: number;
  readonly metalness: number;
  readonly fxIntensity: number;
  readonly crackIntensity: number;
  readonly emblemGlow: number;
  readonly ambientDarkness: number;
  readonly rimLight: number;
  readonly bgTheme: ForgeTheme;
  readonly title: ForgeTitleCue;
  readonly subtitle: ForgeTextCue;
  readonly textPos: ForgeTextPosition;
}

export interface ForgeTemplateOption {
  readonly id: ForgeTemplate;
  readonly name: string;
  readonly description: string;
  readonly wide: boolean;
}

export interface ForgeAspectOption {
  readonly id: ForgeAspect;
  readonly label: string;
}

export interface ForgeThemeOption {
  readonly id: ForgeTheme;
  readonly label: string;
}

export interface ForgeFontOption {
  readonly id: ForgeFontFamily;
  readonly label: string;
}

export interface ForgeAnimationOption {
  readonly id: ForgeTextAnimation;
  readonly label: string;
}

export interface ForgePositionOption {
  readonly id: ForgeTextPosition;
  readonly label: string;
}

export interface ForgeAspectMetrics {
  readonly width: number;
  readonly height: number;
  readonly cameraZ: number;
}

export interface ForgePlaybackSnapshot {
  readonly time: number;
  readonly duration: number;
  readonly playing: boolean;
  readonly exporting: boolean;
  readonly progress: number;
  readonly message: string;
}

export interface TrackSpan {
  readonly left: number;
  readonly width: number;
}
