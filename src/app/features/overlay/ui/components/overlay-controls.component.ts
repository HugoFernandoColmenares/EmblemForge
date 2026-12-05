import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { OVERLAY_BACKDROPS, OVERLAY_THEMES } from '@features/overlay/domain/overlay.data';
import type { OverlayBackdrop, OverlayPlayer, OverlayState, OverlayThemeId } from '@features/overlay/domain/overlay.interface';
import { asOverlayBackdrop, asOverlayTheme } from '@features/overlay/domain/guards';
import { timerLabel, timerRemaining } from '@features/overlay/domain/timer';
import { OverlayStore } from '@features/overlay/application/overlay.store';
import { inputNumber, inputText } from '@shared/util/dom-value';
import { PanelCardComponent } from '@shared/ui/panel-card/panel-card.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';

@Component({
  selector: 'app-overlay-controls',
  imports: [PanelCardComponent, StatusMessageComponent],
  templateUrl: './overlay-controls.component.html',
  styleUrl: './overlay-controls.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OverlayControlsComponent {
  private readonly store = inject(OverlayStore);
  readonly state = input.required<OverlayState>();
  readonly notice = input('');
  readonly now = input(Date.now());
  readonly exportPng = output<void>();
  readonly useKit = output<void>();
  readonly hidePanel = output<void>();

  protected readonly themes = OVERLAY_THEMES;
  protected readonly backdrops = OVERLAY_BACKDROPS;

  protected patch(partial: Partial<OverlayState>): void {
    this.store.patch(partial);
  }

  protected text(event: Event): string { return inputText(event); }
  protected number(event: Event, fallback: number): number { return inputNumber(event, fallback); }

  protected checked(event: Event): boolean {
    const target = event.target;
    return target instanceof HTMLInputElement ? target.checked : false;
  }

  protected themeId(event: Event): OverlayThemeId {
    return asOverlayTheme(inputText(event), this.state().theme);
  }

  protected target(event: Event): 5 | 7 | 10 {
    const value = Number(inputText(event));
    return value === 7 || value === 10 ? value : 5;
  }

  protected backdropId(event: Event): OverlayBackdrop {
    return asOverlayBackdrop(inputText(event), this.state().backdrop);
  }

  protected chooseStyle(style: 'arcade' | 'manuscript'): void {
    this.store.setStyle(style);
  }

  protected chooseTheme(themeId: OverlayThemeId): void {
    this.store.setTheme(themeId);
  }

  protected bump(player: OverlayPlayer, direction: 1 | -1): void {
    this.store.bump(player, direction);
  }

  protected clock(): string {
    return timerLabel(timerRemaining(this.state(), this.now()));
  }

  protected minutes(event: Event): number {
    const value = Number(inputText(event));
    return value === 2 || value === 5 || value === 10 ? value : 3;
  }

  protected setMinutes(event: Event): void {
    this.store.resetTimer(this.minutes(event));
  }

  protected toggleTimer(): void {
    this.store.toggleTimer();
  }

  protected resetTimer(): void {
    this.store.resetTimer();
  }

  protected swap(): void {
    this.store.swapFighters();
  }

  protected hide(): void {
    this.store.hideControls();
    this.hidePanel.emit();
  }
}
