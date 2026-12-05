import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import type { CodexGifScale, CodexPlaybackSnapshot } from '@features/tournament/domain/codex.interface';
import type { WinnerPick } from '@features/tournament/domain/tournament.interface';
import { CodexStore } from '@features/tournament/application/codex.store';
import { PARCHMENT_RENDERER } from '@features/tournament/application/parchment.token';
import { CodexPlayer } from '@features/tournament/infrastructure/codex-player';
import { renderFrameAtTime } from '@features/tournament/infrastructure/codex-scenes';
import { prefersReducedMotion } from '@shared/util/dom-value';
import { ExportController } from '@shared/media/export-controller';
import { loadCanvasFonts } from '@shared/media/studio-fonts';
import { DownloadService } from '@core/services/download.service';
import { SidebarComponent } from '@shared/ui/sidebar/sidebar.component';
import { CodexControlsComponent } from '@features/tournament/ui/components/codex-controls.component';
import { CodexStageComponent } from '@features/tournament/ui/components/codex-stage.component';

@Component({
  selector: 'app-codex-page',
  imports: [SidebarComponent, CodexControlsComponent, CodexStageComponent],
  templateUrl: './codex.page.html',
  styleUrl: './codex.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [CodexStore, { provide: PARCHMENT_RENDERER, useValue: renderFrameAtTime }],
  host: { class: 'workspace' },
})
export class CodexPage {
  private readonly downloads = inject(DownloadService);
  private readonly exports = inject(ExportController);
  private readonly renderFrame = inject(PARCHMENT_RENDERER);
  private readonly stage = viewChild(CodexStageComponent);
  protected readonly store = inject(CodexStore);
  protected readonly title = this.store.title;
  protected readonly participants = this.store.participants;
  protected readonly tournament = this.store.tournament;
  protected readonly jsonText = this.store.jsonText;
  protected readonly status = this.store.status;
  private player: CodexPlayer | null = null;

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
  }

  protected generate(): void {
    try {
      this.player?.setTournament(this.store.generate(), true);
    } catch {
      /* El store ya dejó el mensaje junto al control. */
    }
  }

  protected randomize(): void {
    try {
      this.player?.setTournament(this.store.randomize(), true);
    } catch {
      /* El store ya dejó el mensaje junto al control. */
    }
  }

  protected applyJson(): void {
    try {
      this.player?.setTournament(this.store.applyJson(), true);
    } catch {
      /* El store ya dejó el mensaje junto al JSON. */
    }
  }

  protected downloadJson(): void {
    const blob = new Blob([JSON.stringify(this.tournament(), null, 2)], { type: 'application/json' });
    this.downloads.save(blob, 'codex-torneo.json');
  }

  protected async loadJson(file: File): Promise<void> {
    try {
      this.player?.setTournament(this.store.loadFile(file.name, await file.text()), true);
    } catch {
      /* El store ya dejó el mensaje junto al JSON. */
    }
  }

  protected pickWinner(pick: WinnerPick): void {
    this.player?.setTournament(this.store.pickWinner(pick), false);
  }

  protected toggle(): void { this.player?.toggle(); }
  protected restart(): void { this.player?.restart(); }
  protected seek(time: number): void { this.player?.seek(time); }

  protected async exportVideo(): Promise<void> {
    const message = await this.exports.save('codex-duelli-torneo.webm', () => this.player?.exportVideo() ?? Promise.resolve(null));
    if (message) this.store.failExport(new Error(message));
  }

  protected async exportGif(scale: CodexGifScale): Promise<void> {
    const message = await this.exports.save('codex-duelli-torneo.gif', () => this.player?.exportGif(Number(scale)) ?? Promise.resolve(null));
    if (message) this.store.failExport(new Error(message));
  }

  private boot(): void {
    const canvas = this.stage()?.preview()?.nativeElement;
    if (!canvas || this.player) return;
    void loadCanvasFonts();
    this.player = new CodexPlayer(canvas, (snapshot) => this.playback.set(snapshot), this.renderFrame, prefersReducedMotion());
    this.player.setTournament(this.tournament());
    this.ready.set(true);
  }
}
