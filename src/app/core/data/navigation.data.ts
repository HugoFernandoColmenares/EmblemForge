import type { NavLink } from '@core/interfaces/navigation.interface';

export const NAV_LINKS: readonly NavLink[] = [
  { path: '/', label: 'Inicio', exact: true },
  { path: '/forge', label: 'La Forja', exact: false },
  { path: '/codex', label: 'El Códice', exact: false },
  { path: '/overlay', label: 'El Marcador', exact: false },
];
