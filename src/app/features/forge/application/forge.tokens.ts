import { InjectionToken } from '@angular/core';
import type { ForgePlaybackSnapshot, ForgeProject } from '@features/forge/domain/forge.interface';

export interface ForgeRendererPort {
  loadFile(file: File): Promise<void>;
  useExample(): Promise<void>;
  toggle(): void;
  restart(): void;
  seekRatio(ratio: number): void;
  setProject(project: ForgeProject): void;
  exportVideo(): Promise<Blob>;
  exportGif(): Promise<Blob>;
  dispose(): void;
}

export type ForgeRendererFactory = (
  canvas: HTMLCanvasElement,
  project: ForgeProject,
  reducedMotion: boolean,
  onPlayback: (snapshot: ForgePlaybackSnapshot) => void,
) => ForgeRendererPort;

export const FORGE_RENDERER = new InjectionToken<ForgeRendererFactory>('FORGE_RENDERER');
