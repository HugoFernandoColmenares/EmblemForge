import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { DEFAULT_OVERLAY } from '@features/overlay/domain/overlay.data';
import { isOverlayState } from '@features/overlay/domain/guards';
import type { OverlayState } from '@features/overlay/domain/overlay.interface';
import { OVERLAY_CHANNEL } from '@features/overlay/application/overlay.store';
import { loadVersioned } from '@core/services/local-store';
import { loadCanvasFonts } from '@shared/media/studio-fonts';
import { timerRemaining } from '@features/overlay/domain/timer';
import { OverlayRenderer } from '@features/overlay/infrastructure/overlay-renderer';

const OVERLAY_KEY = 'emblemforge.overlay';

@Component({
  selector: 'app-overlay-output-page',
  templateUrl: './overlay-output.page.html',
  styleUrl: './overlay-output.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'output-stage', '(document:keydown.escape)': 'back()' },
})
export class OverlayOutputPage {
  private readonly router = inject(Router);
  private readonly renderer = new OverlayRenderer();
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('hud');
  private state: OverlayState = loadVersioned(OVERLAY_KEY, 1, (data) => (
    isOverlayState(data) ? { ...DEFAULT_OVERLAY, ...data, backdrop: 'clear', controlsHidden: true } : null
  )) ?? { ...DEFAULT_OVERLAY, backdrop: 'clear' };

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      void loadCanvasFonts().then(() => this.paint());
      const clock = globalThis.setInterval(() => {
        if (!this.state.timerRunning) return;
        if (timerRemaining(this.state, Date.now()) === 0) {
          this.state = { ...this.state, timerRunning: false, timerStartedAt: null, timerRemainingMs: 0 };
        }
        this.paint();
      }, 250);
      destroyRef.onDestroy(() => globalThis.clearInterval(clock));
      if (typeof BroadcastChannel === 'undefined') return;
      const channel = new BroadcastChannel(OVERLAY_CHANNEL);
      channel.onmessage = (event: MessageEvent<OverlayState>) => {
        if (!event.data?.p1Name) return;
        this.state = { ...event.data, backdrop: 'clear', controlsHidden: true };
        this.paint();
      };
    });
  }

  protected back(): void {
    void this.router.navigateByUrl('/overlay');
  }

  private paint(): void {
    const canvas = this.canvas()?.nativeElement;
    if (!canvas) return;
    this.renderer.draw(canvas, this.state);
  }
}
