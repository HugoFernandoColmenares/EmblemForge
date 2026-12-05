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
    label: 'Neón',
    palette: { p1: '#ff007f', p2: '#00f5d4', gold: '#f72585', barStart: '#00f5d4', barEnd: '#3a86ff' },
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

const arcade = OVERLAY_THEMES[0].palette;

export const DEFAULT_OVERLAY: OverlayState = {
  visualStyle: 'arcade',
  theme: 'arcade',
  backdrop: 'checker',
  p1Name: 'RYU',
  p2Name: 'KYO KUSANAGI',
  p1Points: 0,
  p2Points: 0,
  p1Health: 100,
  p2Health: 100,
  p1Color: arcade.p1,
  p2Color: arcade.p2,
  goldColor: arcade.gold,
  barStart: arcade.barStart,
  barEnd: arcade.barEnd,
  centerMain: 'VS',
  roundText: 'ROUND 1',
  showHealth: true,
  controlsHidden: false,
};
