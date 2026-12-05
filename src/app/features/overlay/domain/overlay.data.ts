import type { OverlayBackdropOption, OverlayState, OverlayThemeOption } from '@features/overlay/domain/overlay.interface';

export const OVERLAY_THEMES: readonly OverlayThemeOption[] = [
  {
    id: 'arcade',
    label: 'Street Fighter clásico',
    palette: { p1: '#ff3b30', p2: '#00a8ff', gold: '#ffd000', barStart: '#ffe600', barEnd: '#ff7b00' },
  },
  {
    id: 'kof',
    label: 'King of Fighters',
    palette: { p1: '#ff6b00', p2: '#00d2ff', gold: '#ffaa00', barStart: '#00f2fe', barEnd: '#0072ff' },
  },
  {
    id: 'cyber',
    label: 'Azur y vert',
    palette: { p1: '#1f3a68', p2: '#2f5d3a', gold: '#c9a227', barStart: '#1f3a68', barEnd: '#2f5d3a' },
  },
  {
    id: 'fiore',
    label: 'Tratado carmesí',
    palette: { p1: '#8b1e1e', p2: '#1d3f6e', gold: '#b8860b', barStart: '#b3392b', barEnd: '#6e1414' },
  },
  {
    id: 'sepia',
    label: 'Tinta y oro',
    palette: { p1: '#5c2c16', p2: '#2d4739', gold: '#9c7224', barStart: '#c4963c', barEnd: '#734d14' },
  },
];

export const OVERLAY_BACKDROPS: readonly OverlayBackdropOption[] = [
  { id: 'checker', label: 'Damero transparente' },
  { id: 'dark', label: 'Arena oscura' },
  { id: 'parchment', label: 'Papiro de vista previa' },
  { id: 'chroma', label: 'Croma verde' },
  { id: 'clear', label: 'Transparente' },
];

const treatise = OVERLAY_THEMES.find((theme) => theme.id === 'fiore')?.palette ?? OVERLAY_THEMES[0].palette;

export const DEFAULT_OVERLAY: OverlayState = {
  visualStyle: 'manuscript',
  theme: 'fiore',
  backdrop: 'parchment',
  p1Name: 'FIORE',
  p2Name: 'MEYER',
  p1Points: 0,
  p2Points: 0,
  p1Health: 100,
  p2Health: 100,
  p1Color: treatise.p1,
  p2Color: treatise.p2,
  goldColor: treatise.gold,
  barStart: treatise.barStart,
  barEnd: treatise.barEnd,
  centerMain: 'VS',
  roundText: 'ASALTO I',
  showHealth: false,
  pointsToWin: 5,
  controlsHidden: false,
  doubles: false,
  timerBudgetMs: 180_000,
  timerRemainingMs: 180_000,
  timerRunning: false,
  timerStartedAt: null,
};
