import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal, viewChild } from '@angular/core';
import { IDLE_FORGE_PLAYBACK } from '@core/data/forge.data';
import { DEFAULT_FORGE } from '@core/data/forge.data';
import type { ForgePlaybackSnapshot, ForgeProject } from '@core/interfaces/forge.interface';
import { DownloadService } from '@core/services/download.service';
import { ForgeScene } from '@core/services/forge/forge-scene';
import { errorMessage, prefersReducedMotion } from '@core/services/utils/dom-value';
import { isForgeProject } from '@core/services/utils/unions';
import { loadVersioned, saveVersioned } from '@core/services/local-store';
import { SidebarComponent } from '@shared/components/sidebar/sidebar.component';
import { ForgeControlsComponent } from '@pages/forge/components/forge-controls.component';
import { ForgeStageComponent } from '@pages/forge/components/forge-stage.component';

const FORGE_KEY = 'emblemforge.forge';

@Component({
  selector: 'app-forge-page',
  imports: [SidebarComponent, ForgeControlsComponent, ForgeStageComponent],
  templateUrl: './forge.page.html',
  styleUrl: './forge.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'workspace' },
})
export class ForgePage {
  private readonly downloads = inject(DownloadService);
  private readonly stage = viewChild(ForgeStageComponent);
  private scene: ForgeScene | null = null;
  private booted = false;
  private lastTemplate = DEFAULT_FORGE.template;
  private persistTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly project = signal<ForgeProject>(
    loadVersioned(FORGE_KEY, 1, (data) => (isForgeProject(data) ? data : null)) ?? DEFAULT_FORGE,
  );
  protected readonly playback = signal<ForgePlaybackSnapshot>({ ...IDLE_FORGE_PLAYBACK });
  protected readonly ready = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => this.boot());
    effect(() => {
      const project = this.project();
      globalThis.clearTimeout(this.persistTimer);
      this.persistTimer = globalThis.setTimeout(() => saveVersioned(FORGE_KEY, 1, project), 250);
      if (!this.scene) return;
      const templateChanged = this.booted && project.template !== this.lastTemplate;
      this.lastTemplate = project.template;
      this.scene.setProject(project);
      if (templateChanged) this.scene.restart();
    });
    destroyRef.onDestroy(() => this.scene?.dispose());
  }

  protected async loadFile(file: File): Promise<void> {
    try {
      if (!this.scene) throw new Error('La forja aún no está lista.');
      await this.scene.loadFile(file);
    } catch (error) {
      this.playback.update((snapshot) => ({
        ...snapshot,
        message: errorMessage(error, 'No se pudo cargar el emblema.'),
      }));
    }
  }

  protected useExample(): void {
    void this.scene?.useExample();
  }

  protected toggle(): void {
    this.scene?.toggle();
  }

  protected restart(): void {
    this.scene?.restart();
  }

  protected seek(ratio: number): void {
    this.scene?.seekRatio(ratio);
  }

  protected setDuration(duration: number): void {
    this.project.update((project) => ({ ...project, duration }));
  }

  protected async exportVideo(): Promise<void> {
    await this.export('webm', () => this.scene?.exportVideo() ?? Promise.resolve(null));
  }

  protected async exportGif(): Promise<void> {
    await this.export('gif', () => this.scene?.exportGif() ?? Promise.resolve(null));
  }

  private boot(): void {
    const canvas = this.stage()?.preview()?.nativeElement;
    if (!canvas || this.scene) return;
    try {
      this.scene = new ForgeScene(canvas, this.project(), prefersReducedMotion(), (snapshot) => this.playback.set(snapshot));
      this.booted = true;
      this.ready.set(true);
    } catch (error) {
      this.playback.update((snapshot) => ({ ...snapshot, message: errorMessage(error, 'WebGL no está disponible.') }));
    }
  }

  private async export(kind: 'webm' | 'gif', produce: () => Promise<Blob | null>): Promise<void> {
    try {
      const blob = await produce();
      if (blob) this.downloads.save(blob, `emblema-3d-${this.project().template}.${kind}`);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      this.playback.update((snapshot) => ({
        ...snapshot,
        exporting: false,
        message: errorMessage(error, 'No se pudo exportar.'),
      }));
    }
  }
}
