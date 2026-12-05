import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { OVERLAY_BACKDROPS, OVERLAY_THEMES } from '@core/data/overlay.data';
import type { OverlayBackdrop, OverlayPlayer, OverlayState, OverlayStyle, OverlayThemeId } from '@core/interfaces/overlay.interface';
import { inputNumber, inputText } from '@core/services/utils/dom-value';
import { asOverlayBackdrop, asOverlayTheme } from '@core/services/utils/unions';
import { PanelCardComponent } from '@shared/components/panel-card/panel-card.component';

@Component({
  selector: 'app-overlay-controls',
  imports: [PanelCardComponent],
  templateUrl: './overlay-controls.component.html',
  styleUrl: './overlay-controls.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OverlayControlsComponent {
  readonly state = input.required<OverlayState>();
  readonly notice = input('');
  readonly stateChange = output<OverlayState>();
  readonly exportPng = output<void>();
  readonly hidePanel = output<void>();

  protected readonly themes = OVERLAY_THEMES;
  protected readonly backdrops = OVERLAY_BACKDROPS;
  protected readonly pointScale = [0, 1, 2, 3];

  protected patch(partial: Partial<OverlayState>): void {
    this.stateChange.emit({ ...this.state(), ...partial });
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

  protected backdropId(event: Event): OverlayBackdrop {
    return asOverlayBackdrop(inputText(event), this.state().backdrop);
  }

  protected chooseStyle(style: OverlayStyle): void {
    const theme = OVERLAY_THEMES.find((item) => item.id === (style === 'manuscript' ? 'fiore' : 'arcade')) ?? OVERLAY_THEMES[0];
    const current = this.state();
    const roundText = style === 'manuscript'
      ? (current.roundText === 'ROUND 1' ? 'ASSAULT I' : current.roundText)
      : (current.roundText === 'ASSAULT I' ? 'ROUND 1' : current.roundText);
    this.patch({
      visualStyle: style,
      theme: theme.id,
      p1Color: theme.palette.p1,
      p2Color: theme.palette.p2,
      goldColor: theme.palette.gold,
      barStart: theme.palette.barStart,
      barEnd: theme.palette.barEnd,
      roundText,
    });
  }

  protected chooseTheme(themeId: OverlayThemeId): void {
    const theme = OVERLAY_THEMES.find((item) => item.id === themeId);
    if (!theme) return;
    this.patch({
      theme: theme.id,
      p1Color: theme.palette.p1,
      p2Color: theme.palette.p2,
      goldColor: theme.palette.gold,
      barStart: theme.palette.barStart,
      barEnd: theme.palette.barEnd,
    });
  }

  protected setPoints(player: OverlayPlayer, value: number): void {
    const key = player === 'p1' ? 'p1Points' : 'p2Points';
    const current = this.state()[key];
    this.patch({ [key]: current === value ? Math.max(0, value - 1) : value });
  }

  protected swap(): void {
    const current = this.state();
    this.patch({
      p1Name: current.p2Name,
      p2Name: current.p1Name,
      p1Points: current.p2Points,
      p2Points: current.p1Points,
      p1Health: current.p2Health,
      p2Health: current.p1Health,
    });
  }
}
