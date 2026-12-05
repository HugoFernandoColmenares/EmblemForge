import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('@pages/home/home.page').then((module) => module.HomePage),
    title: 'EmblemForge',
  },
  {
    path: 'forge',
    loadComponent: () => import('@pages/forge/forge.page').then((module) => module.ForgePage),
    title: 'Forja 3D · EmblemForge',
  },
  {
    path: 'codex',
    loadComponent: () => import('@pages/codex/codex.page').then((module) => module.CodexPage),
    title: 'Codex · EmblemForge',
  },
  {
    path: 'overlay',
    loadComponent: () => import('@pages/overlay/overlay.page').then((module) => module.OverlayPage),
    title: 'Overlay · EmblemForge',
  },
  {
    path: 'overlay/output',
    loadComponent: () => import('@pages/overlay/overlay-output.page').then((module) => module.OverlayOutputPage),
    title: 'Marcador · EmblemForge',
  },
  {
    path: '**',
    loadComponent: () => import('@pages/not-found/not-found.page').then((module) => module.NotFoundPage),
    title: 'No encontrado · EmblemForge',
  },
];
