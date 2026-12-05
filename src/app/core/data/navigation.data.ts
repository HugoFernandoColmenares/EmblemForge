import { navLabels } from '@core/i18n/copy';
import type { NavLink } from '@core/interfaces/navigation.interface';

export function navigationLinks(): readonly NavLink[] {
  const labels = navLabels();
  return [
    { path: '/', label: labels.home, exact: true },
    { path: '/forge', label: labels.forge, exact: false },
    { path: '/codex', label: labels.codex, exact: false },
    { path: '/overlay', label: labels.overlay, exact: false },
  ];
}
