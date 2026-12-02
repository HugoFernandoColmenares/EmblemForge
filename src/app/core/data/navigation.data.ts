import type { NavLink } from '@core/interfaces/navigation.interface';

export const NAV_LINKS: readonly NavLink[] = [
  { path: '/', label: 'Inicio', exact: true },
  { path: '/forge', label: 'Forja 3D', exact: false },
  { path: '/codex', label: 'Codex', exact: false },
  { path: '/overlay', label: 'Overlay', exact: false },
];
