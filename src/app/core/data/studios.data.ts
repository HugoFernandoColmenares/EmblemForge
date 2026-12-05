import type { StudioSummary } from '@core/interfaces/studio.interface';

export const STUDIOS: readonly StudioSummary[] = [
  {
    path: '/forge',
    kicker: 'Antes, BlasonFX',
    title: 'La Forja',
    summary: 'Arma el emblema del torneo: extrúyelo, anímalo y séllalo en WebM o GIF.',
  },
  {
    path: '/codex',
    kicker: 'Antes, Codex Duelli',
    title: 'El Códice',
    summary: 'Escribe el cuadro, marca vencedores y deja que el pergamino cuente el torneo.',
  },
  {
    path: '/overlay',
    kicker: 'Antes, Fight HUD',
    title: 'El Marcador',
    summary: 'Lleva el tanteo del asalto y sella un PNG transparente para OBS.',
  },
];
