import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import {
  FORGE_ASPECTS,
  FORGE_FONTS,
  FORGE_TEMPLATES,
  FORGE_THEMES,
  SUBTITLE_ANIMATIONS,
  TEXT_POSITIONS,
  TITLE_ANIMATIONS,
} from '@core/data/forge.data';
import type {
  ForgeAspect,
  ForgeFontFamily,
  ForgeProject,
  ForgeTextAnimation,
  ForgeTextCue,
  ForgeTextPosition,
  ForgeTheme,
  ForgeTitleCue,
} from '@core/interfaces/forge.interface';
import { inputNumber, inputText } from '@core/services/utils/dom-value';
import { PanelCardComponent } from '@shared/components/panel-card/panel-card.component';

@Component({
  selector: 'app-forge-controls',
  imports: [PanelCardComponent, DecimalPipe],
  templateUrl: './forge-controls.component.html',
  styleUrl: './forge-controls.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgeControlsComponent {
  readonly project = input.required<ForgeProject>();
  readonly projectChange = output<ForgeProject>();
  readonly fileSelected = output<File>();
  readonly exampleRequested = output<void>();

  protected readonly dragging = signal(false);
  protected readonly templates = FORGE_TEMPLATES;
  protected readonly themes = FORGE_THEMES;
  protected readonly aspects = FORGE_ASPECTS;
  protected readonly fonts = FORGE_FONTS;
  protected readonly titleAnimations = TITLE_ANIMATIONS;
  protected readonly subtitleAnimations = SUBTITLE_ANIMATIONS;
  protected readonly positions = TEXT_POSITIONS;

  protected patch(partial: Partial<ForgeProject>): void {
    this.projectChange.emit({ ...this.project(), ...partial });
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
    return inputText(event) as ForgeTheme;
  }

  protected aspectValue(event: Event): ForgeAspect {
    return inputText(event) as ForgeAspect;
  }

  protected animValue(event: Event): ForgeTextAnimation {
    return inputText(event) as ForgeTextAnimation;
  }

  protected fontValue(event: Event): ForgeFontFamily {
    return inputText(event) as ForgeFontFamily;
  }

  protected positionValue(event: Event): ForgeTextPosition {
    return inputText(event) as ForgeTextPosition;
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
