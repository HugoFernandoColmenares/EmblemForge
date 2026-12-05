import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'forge', renderMode: RenderMode.Client },
  { path: 'codex', renderMode: RenderMode.Client },
  { path: 'overlay', renderMode: RenderMode.Client },
  { path: 'overlay/output', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server, status: 404 },
];
