import { studioCopy } from '@core/i18n/copy';
import type { StudioSummary } from '@core/interfaces/studio.interface';

export function studioList(): readonly StudioSummary[] {
  const copy = studioCopy();
  return [
    {
      path: '/forge',
      kicker: 'Antes, BlasonFX',
      title: copy.forge,
      summary: copy.forgeSummary,
    },
    {
      path: '/codex',
      kicker: 'Antes, Codex Duelli',
      title: copy.codex,
      summary: copy.codexSummary,
    },
    {
      path: '/overlay',
      kicker: 'Antes, Fight HUD',
      title: copy.overlay,
      summary: copy.overlaySummary,
    },
  ];
}
