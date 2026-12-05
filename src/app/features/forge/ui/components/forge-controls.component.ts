import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import {
  FORGE_ASPECTS,
  FORGE_FONTS,
  FORGE_TEMPLATES,
  FORGE_THEMES,
  SUBTITLE_ANIMATIONS,
  TEXT_POSITIONS,
  TITLE_ANIMATIONS,
} from '@features/forge/domain/forge.data';
import type {
  ForgeAspect,
  ForgeFontFamily,
  ForgeProject,
  ForgeTextAnimation,
  ForgeTextCue,
  ForgeTextPosition,
  ForgeTheme,
  ForgeTitleCue,
} from '@features/forge/domain/forge.interface';
import { ForgeStore } from '@features/forge/application/forge.store';
import { asForgeAnimation, asForgeAspect, asForgeFont, asForgePosition, asForgeTheme } from '@features/forge/domain/guards';
import { inputNumber, inputText } from '@shared/util/dom-value';
import { PanelCardComponent } from '@shared/ui/panel-card/panel-card.component';

function cueTimingError(start: number, end: number, duration: number, label: string): string {
  if (start >= end) return `El inicio del ${label} debe ser menor que el fin.`;
  if (end > duration) return `El fin del ${label} no puede superar la duración (${duration} s).`;
  return '';
}

@Component({
  selector: 'app-forge-controls',
  imports: [PanelCardComponent, DecimalPipe],
  templateUrl: './forge-controls.component.html',
  styleUrl: './forge-controls.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgeControlsComponent {
  private readonly store = inject(ForgeStore);
  readonly project = input.required<ForgeProject>();
  readonly fileSelected = output<File>();
  readonly exampleRequested = output<void>();
  readonly useKit = output<void>();

  protected readonly dragging = signal(false);
  protected readonly titleTimingError = signal('');
  protected readonly subtitleTimingError = signal('');
  protected readonly templates = FORGE_TEMPLATES;
  protected readonly themes = FORGE_THEMES;
  protected readonly aspects = FORGE_ASPECTS;
  protected readonly fonts = FORGE_FONTS;
  protected readonly titleAnimations = TITLE_ANIMATIONS;
  protected readonly subtitleAnimations = SUBTITLE_ANIMATIONS;
  protected readonly positions = TEXT_POSITIONS;

  protected patch(partial: Partial<ForgeProject>): void {
    this.store.patch(partial);
  }

  protected patchTitle(partial: Partial<ForgeTitleCue>): void {
    this.patch({ title: { ...this.project().title, ...partial } });
  }

  protected patchSubtitle(partial: Partial<ForgeTextCue>): void {
    this.patch({ subtitle: { ...this.project().subtitle, ...partial } });
  }

  protected numberValue(event: Event, fallback: number): number {
    return inputNumber(event, fallback);
  }

  protected textValue(event: Event): string {
    return inputText(event);
  }

  protected themeValue(event: Event): ForgeTheme {
    return asForgeTheme(inputText(event), this.project().bgTheme);
  }

  protected aspectValue(event: Event): ForgeAspect {
    return asForgeAspect(inputText(event), this.project().aspect);
  }

  protected animValue(event: Event): ForgeTextAnimation {
    return asForgeAnimation(inputText(event), this.project().title.anim);
  }

  protected fontValue(event: Event): ForgeFontFamily {
    return asForgeFont(inputText(event), this.project().title.font);
  }

  protected positionValue(event: Event): ForgeTextPosition {
    return asForgePosition(inputText(event), this.project().textPos);
  }

  protected setCueTime(cue: 'title' | 'subtitle', field: 'start' | 'end', event: Event): void {
    const raw = inputText(event).trim();
    if (raw === '') return;
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    const project = this.project();
    const current = cue === 'title' ? project.title : project.subtitle;
    const start = field === 'start' ? value : current.start;
    const end = field === 'end' ? value : current.end;
    const error = cueTimingError(start, end, project.duration, cue === 'title' ? 'título' : 'subtítulo');
    if (cue === 'title') this.titleTimingError.set(error);
    else this.subtitleTimingError.set(error);
    if (error) return;
    if (cue === 'title') this.patchTitle({ [field]: value });
    else this.patchSubtitle({ [field]: value });
  }

  protected restoreNumber(event: Event, value: number): void {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.value.trim() === '') {
      target.value = String(value);
    }
  }

  protected choose(event: Event): void {
    const input = event.target;
    const file = input instanceof HTMLInputElement ? input.files?.[0] : undefined;
    if (file) this.fileSelected.emit(file);
  }

  protected over(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  protected drop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files[0];
    if (file) this.fileSelected.emit(file);
  }
}
