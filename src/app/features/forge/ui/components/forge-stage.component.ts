import { DecimalPipe } from '@angular/common';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, viewChild } from '@angular/core';
import { FORGE_TEMPLATES } from '@features/forge/domain/forge.data';
import type { ForgePlaybackSnapshot, ForgeProject, TrackSpan } from '@features/forge/domain/forge.interface';
import { studioCopy } from '@core/i18n/copy';
import { clamp } from '@shared/util/easing';
import { inputNumber } from '@shared/util/dom-value';

@Component({
  selector: 'app-forge-stage',
  imports: [DecimalPipe, StatusMessageComponent],
  templateUrl: './forge-stage.component.html',
  styleUrl: './forge-stage.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'stage' },
})
export class ForgeStageComponent {
  protected readonly folio = studioCopy().forge;
  readonly project = input.required<ForgeProject>();
  readonly playback = input.required<ForgePlaybackSnapshot>();
  readonly ready = input(false);
  readonly togglePlay = output<void>();
  readonly restart = output<void>();
  readonly seek = output<number>();
  readonly durationChange = output<number>();
  readonly exportVideo = output<void>();
  readonly exportGif = output<void>();
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('preview');

  protected readonly playhead = computed(() => {
    const duration = this.playback().duration || 1;
    return clamp((this.playback().time / duration) * 100, 0, 100);
  });
  protected readonly titleSpan = computed(() => this.span(this.project().title.start, this.project().title.end));
  protected readonly subtitleSpan = computed(() => this.span(this.project().subtitle.start, this.project().subtitle.end));
  protected readonly templateName = computed(
    () => FORGE_TEMPLATES.find((item) => item.id === this.project().template)?.name ?? this.project().template,
  );

  preview(): ElementRef<HTMLCanvasElement> | undefined {
    return this.canvas();
  }

  protected changeDuration(event: Event): void {
    this.durationChange.emit(Math.min(15, Math.max(2, inputNumber(event, this.project().duration))));
  }

  protected restoreDuration(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.value.trim() === '') {
      target.value = String(this.project().duration);
    }
  }

  protected scrub(event: PointerEvent): void {
    if (event.type === 'pointermove' && event.buttons === 0) return;
    const track = event.currentTarget;
    if (!(track instanceof HTMLElement)) return;
    if (event.type === 'pointerdown') track.setPointerCapture(event.pointerId);
    const rect = track.getBoundingClientRect();
    this.seek.emit(rect.width === 0 ? 0 : (event.clientX - rect.left) / rect.width);
  }

  private span(start: number, end: number): TrackSpan {
    const duration = Math.max(2, this.project().duration);
    const left = clamp((start / duration) * 100, 0, 100);
    return { left, width: clamp(((end - start) / duration) * 100, 2, 100 - left) };
  }
}
