import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, viewChild } from '@angular/core';
import { DEFAULT_OVERLAY } from '@core/data/overlay.data';
import type { OverlayState } from '@core/interfaces/overlay.interface';
import { loadVersioned } from '@core/services/local-store';
import { OverlayRenderer } from '@core/services/overlay/overlay-renderer';

const OVERLAY_KEY = 'emblemforge.overlay';
const OVERLAY_CHANNEL = 'emblemforge-overlay';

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
    typeof data === 'object' && data !== null && typeof (data as OverlayState).p1Name === 'string'
      ? { ...DEFAULT_OVERLAY, ...(data as OverlayState), backdrop: 'clear', controlsHidden: true }
      : null
  )) ?? { ...DEFAULT_OVERLAY, backdrop: 'clear' };

  constructor() {
    afterNextRender(() => {
      void document.fonts.ready.then(() => this.paint());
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
