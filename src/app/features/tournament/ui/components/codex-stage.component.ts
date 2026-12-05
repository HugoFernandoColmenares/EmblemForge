import { DecimalPipe } from '@angular/common';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';
import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import type { CodexGifScale, CodexPlaybackSnapshot } from '@features/tournament/domain/codex.interface';
import { studioCopy } from '@core/i18n/copy';
import { inputNumber, inputText } from '@shared/util/dom-value';

@Component({
  selector: 'app-codex-stage',
  imports: [DecimalPipe, StatusMessageComponent],
  templateUrl: './codex-stage.component.html',
  styleUrl: './codex-stage.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'stage' },
})
export class CodexStageComponent {
  protected readonly folio = studioCopy().codex;
  readonly playback = input.required<CodexPlaybackSnapshot>();
  readonly ready = input(false);
  readonly togglePlay = output<void>();
  readonly restart = output<void>();
  readonly seek = output<number>();
  readonly exportVideo = output<void>();
  readonly exportGif = output<CodexGifScale>();
  protected readonly scale = signal<CodexGifScale>('0.6667');
  protected readonly seekLabel = computed(() => {
    const snapshot = this.playback();
    return `${snapshot.time.toFixed(1)} segundos de ${snapshot.duration.toFixed(1)}`;
  });
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('stage');

  preview(): ElementRef<HTMLCanvasElement> | undefined {
    return this.canvas();
  }

  protected time(event: Event): number {
    return inputNumber(event, 0);
  }

  protected scaleValue(event: Event): CodexGifScale {
    const value = inputText(event);
    return value === '0.5' || value === '1' ? value : '0.6667';
  }
}
