import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal, viewChild } from '@angular/core';
import { BYE_LABEL, DEFAULT_PARTICIPANTS, DEFAULT_TOURNAMENT_TITLE, PENDING_LABEL } from '@core/data/tournament.data';
import type { CodexGifScale, CodexPlaybackSnapshot } from '@core/interfaces/codex.interface';
import type { StatusMessage } from '@core/interfaces/feedback.interface';
import type { Tournament, WinnerPick } from '@core/interfaces/tournament.interface';
import { DownloadService } from '@core/services/download.service';
import { CodexPlayer } from '@core/services/tournament/codex-player';
import {
  assignWinner,
  buildFromText,
  DEFAULT_BRACKET_SEED,
  randomizeWinners,
  validateTournamentJson,
} from '@core/services/tournament/tournament.engine';
import { errorMessage } from '@core/services/utils/dom-value';
import { describeJsonError } from '@core/services/utils/json-error';
import { loadVersioned, saveVersioned } from '@core/services/local-store';
import { SidebarComponent } from '@shared/components/sidebar/sidebar.component';
import { CodexControlsComponent } from '@pages/codex/components/codex-controls.component';
import { CodexStageComponent } from '@pages/codex/components/codex-stage.component';

const CODEX_KEY = 'emblemforge.codex';
const seeded = buildFromText(DEFAULT_PARTICIPANTS, DEFAULT_TOURNAMENT_TITLE, DEFAULT_BRACKET_SEED);
const restored = loadVersioned(CODEX_KEY, 1, (data) => {
  try {
    return validateTournamentJson(data);
  } catch {
    return null;
  }
});
const initial = restored ?? seeded;

function rosterFrom(tournament: Tournament): string {
  const names = tournament.rondas[0]?.combates.flatMap((match) => [match.izquierda, match.derecha]) ?? [];
  return names.filter((name) => name !== BYE_LABEL && name !== PENDING_LABEL).join('\n');
}

@Component({
  selector: 'app-codex-page',
  imports: [SidebarComponent, CodexControlsComponent, CodexStageComponent],
  templateUrl: './codex.page.html',
  styleUrl: './codex.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'workspace' },
})
export class CodexPage {
  private readonly downloads = inject(DownloadService);
  private readonly stage = viewChild(CodexStageComponent);
  private player: CodexPlayer | null = null;
  private persistTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly title = signal(initial.titulo);
  protected readonly participants = signal(restored ? rosterFrom(restored) : DEFAULT_PARTICIPANTS);
  protected readonly tournament = signal<Tournament>(initial);
  protected readonly jsonText = signal(JSON.stringify(initial, null, 2));
  protected readonly status = signal<StatusMessage>({ text: 'Cuadro listo en el pergamino.', error: false, source: 'general' });
  protected readonly playback = signal<CodexPlaybackSnapshot>({
    time: 0,
    duration: 0,
    playing: false,
    exporting: false,
    progress: 0,
    message: '',
    label: 'Vista previa',
  });
  protected readonly ready = signal(false);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.player?.dispose());
    afterNextRender(() => this.boot());
    effect(() => {
      const tournament = this.tournament();
      globalThis.clearTimeout(this.persistTimer);
      this.persistTimer = globalThis.setTimeout(() => saveVersioned(CODEX_KEY, 1, tournament), 250);
    });
  }

  protected generate(): void {
    try {
      this.replace(buildFromText(this.participants(), this.title()), 'Cuadro generado en el pergamino.');
    } catch (error) {
      this.fail(error, 'generate');
    }
  }

  protected randomize(): void {
    try {
      this.replace(randomizeWinners(this.tournament()), 'Suerte echada: vencedores sorteados.');
    } catch (error) {
      this.fail(error, 'generate');
    }
  }

  protected applyJson(): void {
    try {
      const next = validateTournamentJson(JSON.parse(this.jsonText()));
      this.title.set(next.titulo);
      this.replace(next, 'JSON validado y aplicado al pergamino.');
    } catch (error) {
      this.failJson(error);
    }
  }

  protected downloadJson(): void {
    const blob = new Blob([JSON.stringify(this.tournament(), null, 2)], { type: 'application/json' });
    this.downloads.save(blob, 'codex-torneo.json');
  }

  protected async loadJson(file: File): Promise<void> {
    try {
      const next = validateTournamentJson(JSON.parse(await file.text()));
      this.title.set(next.titulo);
      this.jsonText.set(JSON.stringify(next, null, 2));
      this.replace(next, `Archivo «${file.name}» cargado.`);
    } catch (error) {
      this.failJson(error);
    }
  }

  protected pickWinner(pick: WinnerPick): void {
    const next = assignWinner(this.tournament(), pick.roundIndex, pick.matchIndex, pick.side);
    this.tournament.set(next);
    this.jsonText.set(JSON.stringify(next, null, 2));
    this.player?.setTournament(next, false);
  }

  protected toggle(): void { this.player?.toggle(); }
  protected restart(): void { this.player?.restart(); }
  protected seek(time: number): void { this.player?.seek(time); }

  protected async exportVideo(): Promise<void> {
    await this.export('codex-duelli-torneo.webm', () => this.player?.exportVideo());
  }

  protected async exportGif(scale: CodexGifScale): Promise<void> {
    await this.export('codex-duelli-torneo.gif', () => this.player?.exportGif(Number(scale)));
  }

  private boot(): void {
    const canvas = this.stage()?.preview()?.nativeElement;
    if (!canvas || this.player) return;
    this.player = new CodexPlayer(canvas, (snapshot) => this.playback.set(snapshot));
    this.player.setTournament(this.tournament());
    this.ready.set(true);
  }

  private fail(error: unknown, source: StatusMessage['source']): void {
    this.status.set({ text: errorMessage(error, 'No se pudo actualizar el cuadro.'), error: true, source });
  }

  private failJson(error: unknown): void {
    this.status.set({ text: describeJsonError(error, this.jsonText()), error: true, source: 'json' });
  }

  private replace(next: Tournament, message: string): void {
    this.tournament.set(next);
    this.jsonText.set(JSON.stringify(next, null, 2));
    this.player?.setTournament(next, true);
    this.status.set({ text: message, error: false, source: 'general' });
  }

  private async export(filename: string, produce: () => Promise<Blob> | undefined): Promise<void> {
    try {
      const blob = await produce();
      if (blob) this.downloads.save(blob, filename);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      this.status.set({ text: errorMessage(error, 'No se pudo exportar.'), error: true, source: 'general' });
    }
  }
}
