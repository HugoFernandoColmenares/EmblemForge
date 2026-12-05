import type { OverlayState, OverlayStyle } from '@features/overlay/domain/overlay.interface';
import { drawArcadeHud } from '@features/overlay/infrastructure/overlay-arcade';
import { drawManuscriptHud } from '@features/overlay/infrastructure/overlay-manuscript';

export const HUD_STYLES: Record<OverlayStyle, (ctx: CanvasRenderingContext2D, state: OverlayState) => void> = {
  arcade: drawArcadeHud,
  manuscript: drawManuscriptHud,
};

export class OverlayRenderer {
  draw(canvas: HTMLCanvasElement, state: OverlayState): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.paint(ctx, state);
  }

  toBlob(state: OverlayState): Promise<Blob> {
    const canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return Promise.reject(new Error('Canvas 2D no disponible.'));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.paint(ctx, state);
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo crear el PNG.'))), 'image/png');
    });
  }

  private paint(ctx: CanvasRenderingContext2D, state: OverlayState): void {
    HUD_STYLES[state.visualStyle](ctx, state);
  }
}
