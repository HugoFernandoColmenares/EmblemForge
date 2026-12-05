import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { StatusMessage } from '@shared/ui/status-message.interface';
import type { CuadroFormato, Tournament, TournamentMatch, WinnerPick, WinnerSide } from '@features/tournament/domain/tournament.interface';
import { resolveMatchWinnerSide } from '@features/tournament/infrastructure/tournament.engine';
import { inputNumber, inputText } from '@shared/util/dom-value';
import { PanelCardComponent } from '@shared/ui/panel-card/panel-card.component';
import { StatusMessageComponent } from '@shared/ui/status-message/status-message.component';

@Component({
  selector: 'app-codex-controls',
  imports: [PanelCardComponent, StatusMessageComponent],
  templateUrl: './codex-controls.component.html',
  styleUrl: './codex-controls.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CodexControlsComponent {
  readonly title = input.required<string>();
  readonly formato = input.required<CuadroFormato>();
  readonly participants = input.required<string>();
  readonly tournament = input.required<Tournament>();
  readonly jsonText = input.required<string>();
  readonly status = input.required<StatusMessage>();
  readonly beat = input.required<number>();
  readonly titleChange = output<string>();
  readonly formatoChange = output<CuadroFormato>();
  readonly participantsChange = output<string>();
  readonly importRoster = output<string>();
  readonly useKit = output<void>();
  readonly jsonChange = output<string>();
  readonly generate = output<void>();
  readonly randomize = output<void>();
  readonly applyJson = output<void>();
  readonly downloadJson = output<void>();
  readonly loadJson = output<File>();
  readonly winner = output<WinnerPick>();
  readonly beatChange = output<number>();

  protected text(event: Event): string {
    return inputText(event);
  }

  protected beatOf(event: Event): number {
    return inputNumber(event, this.beat());
  }

  protected formatoOf(event: Event): CuadroFormato {
    const value = inputText(event);
    return value === 'doble' || value === 'grupos' ? value : 'eliminacion';
  }

  protected async readRosterFile(event: Event): Promise<void> {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.importRoster.emit(await file.text());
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
