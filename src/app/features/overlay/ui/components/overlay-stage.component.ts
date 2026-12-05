import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core';
import type { OverlayState } from '@features/overlay/domain/overlay.interface';

@Component({
  selector: 'app-overlay-stage',
  templateUrl: './overlay-stage.component.html',
  styleUrl: './overlay-stage.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'stage' },
})
export class OverlayStageComponent {
  readonly state = input.required<OverlayState>();
  readonly showControls = output<void>();
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('hud');
  private readonly reveal = viewChild<ElementRef<HTMLButtonElement>>('revealPanel');

  preview(): ElementRef<HTMLCanvasElement> | undefined {
    return this.canvas();
  }

  focusReveal(): void {
    this.reveal()?.nativeElement.focus();
  }
}
