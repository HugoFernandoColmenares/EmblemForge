import type {
  ForgeAnimationOption,
  ForgeAspect,
  ForgeAspectOption,
  ForgeFontOption,
  ForgeAspectMetrics,
  ForgePositionOption,
  ForgeProject,
  ForgeTemplateOption,
  ForgeTheme,
  ForgeThemeOption,
} from '@features/forge/domain/forge.interface';

export const DEFAULT_FORGE: ForgeProject = {
  template: 'armagedon',
  duration: 5,
  aspect: '16:9',
  depth: 0.22,
  metalness: 0.35,
  fxIntensity: 1.2,
  crackIntensity: 1.3,
  emblemGlow: 1,
  ambientDarkness: 0.35,
  rimLight: 1.1,
  bgTheme: 'obsidian',
  title: {
    text: 'TORNEO DE ARMAS LIBRE',
    start: 1.3,
    end: 5,
    color: '#fde68a',
    anim: 'slam',
    font: 'Cinzel',
  },
  subtitle: {
    text: 'ARMAGEDÓN',
    start: 1.8,
    end: 5,
    color: '#ef4444',
    anim: 'fire',
  },
  textPos: 'bottom',
};

export const FORGE_TEMPLATES: readonly ForgeTemplateOption[] = [
  { id: 'armagedon', name: 'Impacto Armagedón', description: 'Cae, gira y abre grietas de fuego en el suelo.', wide: true },
  { id: 'orbita', name: 'Órbita real', description: 'Levitación, giro completo y aura dorada.', wide: false },
  { id: 'forja', name: 'Forja de guerra', description: 'Golpe de acero y chispas fundidas.', wide: false },
  { id: 'espectral', name: 'Sello de tierra', description: 'Emerge de un sello dorado en el suelo.', wide: false },
  { id: 'carga', name: 'Carga frontal', description: 'Embiste desde el fondo con onda expansiva.', wide: false },
];

export const FORGE_ASPECTS: readonly ForgeAspectOption[] = [
  { id: '16:9', label: '16:9 · 1280×720' },
  { id: '1:1', label: '1:1 · 800×800' },
  { id: '9:16', label: '9:16 · 720×1280' },
];

export const FORGE_ASPECT_METRICS: Record<ForgeAspect, ForgeAspectMetrics> = {
  '16:9': { width: 1280, height: 720, cameraZ: 6.4 },
  '1:1': { width: 800, height: 800, cameraZ: 6.4 },
  '9:16': { width: 720, height: 1280, cameraZ: 8.2 },
};

export const FORGE_THEMES: readonly ForgeThemeOption[] = [
  { id: 'obsidian', label: 'Obsidiana oscura' },
  { id: 'arena', label: 'Arena de torneo' },
  { id: 'mystic', label: 'Noche arcana' },
];

export const FORGE_FLOOR_HEX: Record<ForgeTheme, number> = {
  obsidian: 0x0d0b10,
  arena: 0x1b1713,
  mystic: 0x090d1f,
};

export const FORGE_BACKGROUNDS: Record<ForgeTheme, readonly [string, string, string]> = {
  obsidian: ['#231412', '#110d14', '#050508'],
  arena: ['#332519', '#1a1410', '#080706'],
  mystic: ['#171f3d', '#0d1024', '#04050c'],
};

export const FORGE_FONTS: readonly ForgeFontOption[] = [
  { id: 'Cinzel', label: 'Cinzel' },
  { id: 'Bebas Neue', label: 'Bebas Neue' },
  { id: 'Montserrat', label: 'Montserrat' },
];

export const TITLE_ANIMATIONS: readonly ForgeAnimationOption[] = [
  { id: 'slam', label: 'Golpe de impacto' },
  { id: 'fire', label: 'Resplandor en llamas' },
  { id: 'rise', label: 'Aparición cinemática' },
  { id: 'slideLeft', label: 'Deslizar a la izquierda' },
];

export const SUBTITLE_ANIMATIONS: readonly ForgeAnimationOption[] = [
  { id: 'fire', label: 'Fuego expansivo' },
  { id: 'slam', label: 'Golpe de impacto' },
  { id: 'rise', label: 'Aparición cinemática' },
  { id: 'slideRight', label: 'Deslizar a la derecha' },
];

export const TEXT_POSITIONS: readonly ForgePositionOption[] = [
  { id: 'bottom', label: 'Abajo' },
  { id: 'top', label: 'Arriba' },
  { id: 'center', label: 'Centro' },
];

export const IDLE_FORGE_PLAYBACK = {
  time: 0,
  duration: DEFAULT_FORGE.duration,
  playing: false,
  exporting: false,
  progress: 0,
  message: '',
} as const;
