import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { StatusMessage } from '@core/interfaces/feedback.interface';
import type { Tournament, TournamentMatch, WinnerPick, WinnerSide } from '@core/interfaces/tournament.interface';
import { resolveMatchWinnerSide } from '@core/services/tournament/tournament.engine';
import { inputText } from '@core/services/utils/dom-value';
import { PanelCardComponent } from '@shared/components/panel-card/panel-card.component';

@Component({
  selector: 'app-codex-controls',
  imports: [PanelCardComponent],
  templateUrl: './codex-controls.component.html',
  styleUrl: './codex-controls.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CodexControlsComponent {
  readonly title = input.required<string>();
  readonly participants = input.required<string>();
  readonly tournament = input.required<Tournament>();
  readonly jsonText = input.required<string>();
  readonly status = input.required<StatusMessage>();
  readonly titleChange = output<string>();
  readonly participantsChange = output<string>();
  readonly jsonChange = output<string>();
  readonly generate = output<void>();
  readonly randomize = output<void>();
  readonly applyJson = output<void>();
  readonly downloadJson = output<void>();
  readonly loadJson = output<File>();
  readonly winner = output<WinnerPick>();

  protected text(event: Event): string {
    return inputText(event);
  }

  protected side(match: TournamentMatch): WinnerSide | null {
    return resolveMatchWinnerSide(match);
  }

  protected choose(event: Event): void {
    const target = event.target;
    const file = target instanceof HTMLInputElement ? target.files?.[0] : undefined;
    if (file) this.loadJson.emit(file);
  }
}
