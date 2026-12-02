import type { StudioSummary } from '@core/interfaces/studio.interface';

export const STUDIOS: readonly StudioSummary[] = [
  {
    path: '/forge',
    kicker: 'BlasonFX',
    title: 'Forja 3D',
    summary: 'Extruye un emblema PNG, lo anima con impacto, órbita, forja, portal o carga, y exporta WebM o GIF.',
  },
  {
    path: '/codex',
    kicker: 'Codex Duelli',
    title: 'Pergamino',
    summary: 'Arma el cuadro, designa vencedores y reproduce el tratado animado para vídeo, GIF o JSON.',
  },
  {
    path: '/overlay',
    kicker: 'Fight HUD',
    title: 'Overlay',
    summary: 'Compón el marcador arcade o de manual antiguo y descarga un PNG transparente para OBS.',
  },
];
