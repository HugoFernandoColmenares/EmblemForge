import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal, viewChild } from '@angular/core';
import { IDLE_FORGE_PLAYBACK } from '@features/forge/domain/forge.data';
import type { ForgePlaybackSnapshot } from '@features/forge/domain/forge.interface';
import { ForgeScene } from '@features/forge/infrastructure/forge-scene';
import { FORGE_RENDERER, type ForgeRendererPort } from '@features/forge/application/forge.tokens';
import { ForgeStore } from '@features/forge/application/forge.store';
import { loadEventKit } from '@core/event/event-kit';
import { prefersReducedMotion } from '@shared/util/dom-value';
import { ExportController } from '@shared/media/export-controller';
import { loadCanvasFonts } from '@shared/media/studio-fonts';
import { FolioSwitchComponent } from '@shared/ui/folio-switch/folio-switch.component';
import { SidebarComponent } from '@shared/ui/sidebar/sidebar.component';
import { ForgeControlsComponent } from '@features/forge/ui/components/forge-controls.component';
import { ForgeStageComponent } from '@features/forge/ui/components/forge-stage.component';

@Component({
  selector: 'app-forge-page',
  imports: [FolioSwitchComponent, SidebarComponent, ForgeControlsComponent, ForgeStageComponent],
  host: {
    class: 'workspace',
    '(document:keydown)': 'onKey($event)',
  },
  templateUrl: './forge.page.html',
  styleUrl: './forge.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    ForgeStore,
    {
      provide: FORGE_RENDERER,
      useValue: (
        canvas: HTMLCanvasElement,
        project: Parameters<ForgeScene['setProject']>[0],
        reducedMotion: boolean,
        onPlayback: (snapshot: ForgePlaybackSnapshot) => void,
      ) => new ForgeScene(canvas, project, reducedMotion, onPlayback),
    },
  ],
})
export class ForgePage {
  private readonly exports = inject(ExportController);
  private readonly createScene = inject(FORGE_RENDERER);
  private readonly stage = viewChild(ForgeStageComponent);
  protected readonly store = inject(ForgeStore);
  protected readonly project = this.store.project;
  private scene: ForgeRendererPort | null = null;
  private booted = false;
  private lastTemplate = this.project().template;

  protected readonly playback = signal<ForgePlaybackSnapshot>({ ...IDLE_FORGE_PLAYBACK });
  protected readonly ready = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => this.boot());
    effect(() => {
      const project = this.project();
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
        message: error instanceof Error ? error.message : 'No se pudo cargar el emblema.',
      }));
    }
  }

  protected useExample(): void {
    void this.scene?.useExample();
  }

  protected applyKit(): void {
    const kit = loadEventKit();
    if (!kit.title && !kit.emblemDataUrl) {
      this.playback.update((snapshot) => ({ ...snapshot, message: 'El kit del evento todavía está vacío.' }));
      return;
    }
    if (kit.title) this.store.patch({ title: { ...this.project().title, text: kit.title } });
    if (!kit.emblemDataUrl) return;
    void fetch(kit.emblemDataUrl)
      .then((response) => response.blob())
      .then((blob) => this.loadFile(new File([blob], kit.emblemName || 'emblema.png', { type: blob.type || 'image/png' })))
      .catch(() => this.playback.update((snapshot) => ({ ...snapshot, message: 'No se pudo abrir el emblema del kit.' })));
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
    this.store.setDuration(duration);
  }

  protected onKey(event: KeyboardEvent): void {
    if (isField(event.target)) return;
    if (event.code === 'Space') {
      event.preventDefault();
      this.toggle();
    }
    if (event.key.toLowerCase() === 'e') {
      event.preventDefault();
      void this.exportVideo();
    }
  }

  protected async exportVideo(): Promise<void> {
    const message = await this.exports.save(
      `emblema-3d-${this.project().template}.webm`,
      () => this.scene?.exportVideo() ?? Promise.resolve(null),
    );
    if (message) this.playback.update((snapshot) => ({ ...snapshot, exporting: false, message }));
  }

  protected async exportGif(): Promise<void> {
    const message = await this.exports.save(
      `emblema-3d-${this.project().template}.gif`,
      () => this.scene?.exportGif() ?? Promise.resolve(null),
    );
    if (message) this.playback.update((snapshot) => ({ ...snapshot, exporting: false, message }));
  }

  private boot(): void {
    const canvas = this.stage()?.preview()?.nativeElement;
    if (!canvas || this.scene) return;
    void loadCanvasFonts();
    try {
      this.scene = this.createScene(canvas, this.project(), prefersReducedMotion(), (snapshot) => this.playback.set(snapshot));
      this.booted = true;
      this.ready.set(true);
    } catch (error) {
      this.playback.update((snapshot) => ({
        ...snapshot,
        message: error instanceof Error ? error.message : 'WebGL no está disponible.',
      }));
    }
  }
}

function isField(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}
