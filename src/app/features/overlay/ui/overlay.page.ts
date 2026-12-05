import { afterNextRender, ChangeDetectionStrategy, Component, effect, inject, Injector, signal, viewChild } from '@angular/core';
import { OverlayStore } from '@features/overlay/application/overlay.store';
import { OverlayRenderer } from '@features/overlay/infrastructure/overlay-renderer';
import { errorMessage, slugify } from '@shared/util/dom-value';
import { loadCanvasFonts } from '@shared/media/studio-fonts';
import { DownloadService } from '@core/services/download.service';
import { FolioSwitchComponent } from '@shared/ui/folio-switch/folio-switch.component';
import { SidebarComponent } from '@shared/ui/sidebar/sidebar.component';
import { OverlayControlsComponent } from '@features/overlay/ui/components/overlay-controls.component';
import { OverlayStageComponent } from '@features/overlay/ui/components/overlay-stage.component';

@Component({
  selector: 'app-overlay-page',
  imports: [FolioSwitchComponent, SidebarComponent, OverlayControlsComponent, OverlayStageComponent],
  templateUrl: './overlay.page.html',
  styleUrl: './overlay.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [OverlayStore],
  host: {
    class: 'workspace',
    '[class.is-controls-hidden]': 'state().controlsHidden',
    '(document:keydown)': 'onKey($event)',
  },
})
export class OverlayPage {
  private readonly downloads = inject(DownloadService);
  private readonly injector = inject(Injector);
  private readonly renderer = new OverlayRenderer();
  private readonly stage = viewChild(OverlayStageComponent);
  private readonly fontsReady = signal(false);
  protected readonly store = inject(OverlayStore);
  protected readonly state = this.store.state;
  protected readonly notice = this.store.notice;

  constructor() {
    afterNextRender(() => {
      void loadCanvasFonts().then(() => this.fontsReady.set(true));
    });
    effect(() => {
      this.fontsReady();
      const canvas = this.stage()?.preview()?.nativeElement;
      if (!canvas) return;
      this.renderer.draw(canvas, this.state());
    });
  }

  protected hidePanel(): void {
    afterNextRender(() => this.stage()?.focusReveal(), { injector: this.injector });
  }

  protected showPanel(): void {
    this.store.showControls();
  }

  protected onKey(event: KeyboardEvent): void {
    if (isTyping(event.target)) return;
    const key = event.key.toLowerCase();
    if (key === 'q') this.store.bump('p1', 1);
    if (key === 'a') this.store.bump('p1', -1);
    if (key === 'p') this.store.bump('p2', 1);
    if (key === 'l') this.store.bump('p2', -1);
    if (key === 's') this.store.swapFighters();
    if (key === 'e') {
      event.preventDefault();
      void this.exportPng();
    }
  }

  protected async exportPng(): Promise<void> {
    const current = this.state();
    try {
      await loadCanvasFonts();
      const blob = await this.renderer.toBlob(current);
      const prefix = current.visualStyle === 'manuscript' ? 'papiro' : 'arcade';
      this.downloads.save(blob, `overlay-${prefix}-${slugify(current.p1Name)}-vs-${slugify(current.p2Name)}.png`);
      this.notice.set('PNG transparente listo.');
    } catch (error) {
      this.notice.set(errorMessage(error, 'No se pudo exportar el PNG.'));
    }
  }
}

function isTyping(target: EventTarget | null): boolean {
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  if (!(target instanceof HTMLInputElement)) return false;
  return target.type === 'text' || target.type === 'number' || target.type === 'search' || target.type === 'url' || target.type === 'email';
}
