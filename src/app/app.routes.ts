import { Routes } from '@angular/router';

const homeDescription = 'Estudio para animar emblemas 3D, cuadros de torneo en pergamino y overlays de combate.';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('@pages/home/home.page').then((module) => module.HomePage),
    title: 'EmblemForge',
    data: { description: homeDescription, canonical: '/' },
  },
  {
    path: 'forge',
    loadComponent: () => import('@features/forge').then((module) => module.ForgePage),
    title: 'La Forja · EmblemForge',
    data: { description: 'Extruye un emblema PNG, anímalo y expórtalo a WebM o GIF.', canonical: '/forge' },
  },
  {
    path: 'codex',
    loadComponent: () => import('@features/tournament').then((module) => module.CodexPage),
    title: 'El Códice · EmblemForge',
    data: { description: 'Cuadro de torneo sobre pergamino, con siembra, vencedores y exportación.', canonical: '/codex' },
  },
  {
    path: 'overlay',
    loadComponent: () => import('@features/overlay').then((module) => module.OverlayPage),
    title: 'El Marcador · EmblemForge',
    data: { description: 'Marcador de combate en estilo arcade o de tratado, exportable a PNG.', canonical: '/overlay' },
  },
  {
    path: 'overlay/output',
    loadComponent: () => import('@features/overlay').then((module) => module.OverlayOutputPage),
    title: 'Marcador · EmblemForge',
    data: { description: 'Salida sin interfaz para una fuente de navegador en OBS.', canonical: '/overlay/output' },
  },
  {
    path: '**',
    loadComponent: () => import('@pages/not-found/not-found.page').then((module) => module.NotFoundPage),
    title: 'No encontrado · EmblemForge',
    data: { description: 'Esa ruta no existe en EmblemForge.', canonical: '/' },
  },
];
