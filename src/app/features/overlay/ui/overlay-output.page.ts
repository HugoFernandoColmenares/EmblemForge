import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, viewChild } from '@angular/core';
import { DEFAULT_OVERLAY } from '@features/overlay/domain/overlay.data';
import { isOverlayState } from '@features/overlay/domain/guards';
import type { OverlayState } from '@features/overlay/domain/overlay.interface';
import { OVERLAY_CHANNEL } from '@features/overlay/application/overlay.store';
import { loadVersioned } from '@core/services/local-store';
import { loadCanvasFonts } from '@shared/media/studio-fonts';
import { OverlayRenderer } from '@features/overlay/infrastructure/overlay-renderer';

const OVERLAY_KEY = 'emblemforge.overlay';

@Component({
  selector: 'app-overlay-output-page',
  templateUrl: './overlay-output.page.html',
  styleUrl: './overlay-output.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'output-stage' },
})
export class OverlayOutputPage {
  private readonly renderer = new OverlayRenderer();
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('hud');
  private state: OverlayState = loadVersioned(OVERLAY_KEY, 1, (data) => (
    isOverlayState(data) ? { ...DEFAULT_OVERLAY, ...data, backdrop: 'clear', controlsHidden: true } : null
  )) ?? { ...DEFAULT_OVERLAY, backdrop: 'clear' };

  constructor() {
    afterNextRender(() => {
      void loadCanvasFonts().then(() => this.paint());
      if (typeof BroadcastChannel === 'undefined') return;
      const channel = new BroadcastChannel(OVERLAY_CHANNEL);
      channel.onmessage = (event: MessageEvent<OverlayState>) => {
        if (!event.data?.p1Name) return;
        this.state = { ...event.data, backdrop: 'clear', controlsHidden: true };
        this.paint();
      };
    });
  }

  private paint(): void {
    const canvas = this.canvas()?.nativeElement;
    if (!canvas) return;
    this.renderer.draw(canvas, this.state);
  }
}
