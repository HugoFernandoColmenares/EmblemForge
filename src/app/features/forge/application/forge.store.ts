import { Injectable, effect, signal } from '@angular/core';
import { DEFAULT_FORGE } from '@features/forge/domain/forge.data';
import type { ForgeProject, ForgeTextCue, ForgeTitleCue } from '@features/forge/domain/forge.interface';
import { isForgeProject } from '@features/forge/domain/guards';
import { loadVersioned, saveVersioned } from '@core/services/local-store';

const FORGE_KEY = 'emblemforge.forge';
const TITLE_LIMIT = 80;

@Injectable()
export class ForgeStore {
  readonly project = signal<ForgeProject>(loadVersioned(FORGE_KEY, 1, (data) => (isForgeProject(data) ? data : null)) ?? DEFAULT_FORGE);

  constructor() {
    effect((onCleanup) => {
      const project = this.project();
      const timer = globalThis.setTimeout(() => saveVersioned(FORGE_KEY, 1, project), 250);
      onCleanup(() => globalThis.clearTimeout(timer));
    });
  }

  patch(partial: Partial<ForgeProject>): void {
    this.project.update((current) => ({
      ...current,
      ...partial,
      title: clampCue(partial.title ? { ...current.title, ...partial.title } : current.title),
      subtitle: clampCue(partial.subtitle ? { ...current.subtitle, ...partial.subtitle } : current.subtitle),
      duration: partial.duration === undefined ? current.duration : clampDuration(partial.duration),
    }));
  }

  setDuration(duration: number): void {
    this.patch({ duration });
  }

  setTitleStart(start: number): void {
    this.patch({ title: { ...this.project().title, start } });
  }

  setTitleEnd(end: number): void {
    this.patch({ title: { ...this.project().title, end } });
  }
}

function clampDuration(duration: number): number {
  if (!Number.isFinite(duration)) return DEFAULT_FORGE.duration;
  return Math.min(15, Math.max(2, duration));
}

function clampCue<T extends ForgeTitleCue | ForgeTextCue>(cue: T): T {
  return { ...cue, text: cue.text.slice(0, TITLE_LIMIT) };
}
