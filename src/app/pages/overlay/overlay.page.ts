import { afterNextRender, ChangeDetectionStrategy, Component, effect, inject, Injector, signal, viewChild } from '@angular/core';
import { DEFAULT_OVERLAY } from '@core/data/overlay.data';
import type { OverlayState } from '@core/interfaces/overlay.interface';
import { DownloadService } from '@core/services/download.service';
import { OverlayRenderer } from '@core/services/overlay/overlay-renderer';
import { errorMessage, slugify } from '@core/services/utils/dom-value';
import { SidebarComponent } from '@shared/components/sidebar/sidebar.component';
import { OverlayControlsComponent } from '@pages/overlay/components/overlay-controls.component';
import { OverlayStageComponent } from '@pages/overlay/components/overlay-stage.component';

@Component({
  selector: 'app-overlay-page',
  imports: [SidebarComponent, OverlayControlsComponent, OverlayStageComponent],
  templateUrl: './overlay.page.html',
  styleUrl: './overlay.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'workspace',
    '[class.is-controls-hidden]': 'state().controlsHidden',
  },
})
export class OverlayPage {
  private readonly downloads = inject(DownloadService);
  private readonly injector = inject(Injector);
  private readonly renderer = new OverlayRenderer();
  private readonly stage = viewChild(OverlayStageComponent);
  private readonly fontsReady = signal(false);

  protected readonly state = signal<OverlayState>(DEFAULT_OVERLAY);
  protected readonly notice = signal('');

  constructor() {
    afterNextRender(() => {
      void document.fonts.ready.then(() => this.fontsReady.set(true));
    });
    effect(() => {
      this.fontsReady();
      const canvas = this.stage()?.preview()?.nativeElement;
      if (!canvas) return;
      this.renderer.draw(canvas, this.state());
    });
  }

  protected hidePanel(): void {
    this.state.update((current) => ({ ...current, controlsHidden: true }));
    afterNextRender(() => this.stage()?.focusReveal(), { injector: this.injector });
  }

  protected showPanel(): void {
    this.state.update((current) => ({ ...current, controlsHidden: false }));
  }

  protected async exportPng(): Promise<void> {
    const current = this.state();
    try {
      await document.fonts.ready;
      const blob = await this.renderer.toBlob(current);
      const prefix = current.visualStyle === 'manuscript' ? 'papiro' : 'arcade';
      this.downloads.save(blob, `overlay-${prefix}-${slugify(current.p1Name)}-vs-${slugify(current.p2Name)}.png`);
      this.notice.set('PNG transparente listo.');
    } catch (error) {
      this.notice.set(errorMessage(error, 'No se pudo exportar el PNG.'));
    }
  }
}
