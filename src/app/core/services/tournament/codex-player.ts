import type { CodexPlaybackSnapshot } from '@core/interfaces/codex.interface';
import type { Tournament } from '@core/interfaces/tournament.interface';
import { encodePaletteGif } from '@core/services/media/palette-gif.encoder';
import { recordRealtimeWebm } from '@core/services/media/webm-recorder';
import { buildTimeline } from '@core/services/tournament/codex-timeline';
import { renderFrameAtTime } from '@core/services/tournament/codex-scenes';

export class CodexPlayer {
  private tournament: Tournament | null = null;
  private timeline = buildTimeline({ titulo: '', rondas: [{ nombre: 'Final', combates: [{ izquierda: '—', derecha: '—' }] }] });
  private time = 0;
  private playing = false;
  private exporting = false;
  private label = 'Vista previa';
  private raf = 0;
  private lastTick = 0;
  private exportAbort: AbortController | null = null;
  private readonly context: CanvasRenderingContext2D;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onPlayback: (snapshot: CodexPlaybackSnapshot) => void,
  ) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D no disponible.');
    this.context = context;
  }

  setTournament(tournament: Tournament, resetTime = true): void {
    this.tournament = tournament;
    this.timeline = buildTimeline(tournament);
    this.time = resetTime ? 0 : Math.min(this.time, this.timeline.totalDuration);
    if (resetTime) this.playing = false;
    this.draw();
    this.publish();
    void document.fonts?.ready.then(() => {
      if (!this.exporting) this.draw();
    });
  }

  toggle(): void {
    if (this.exporting || !this.tournament) return;
    if (this.playing) {
      this.playing = false;
      cancelAnimationFrame(this.raf);
      this.publish();
      return;
    }
    if (this.time >= this.timeline.totalDuration) this.time = 0;
    this.playing = true;
    this.lastTick = performance.now();
    this.raf = requestAnimationFrame((now) => this.loop(now));
    this.publish();
  }

  restart(): void {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.time = 0;
    this.draw();
    this.publish();
  }

  seek(time: number): void {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.time = Math.max(0, Math.min(this.timeline.totalDuration, time));
    this.draw();
    this.publish();
  }

  async exportVideo(): Promise<Blob> {
    if (!this.tournament) throw new Error('No hay un cuadro para exportar.');
    this.restart();
    this.exporting = true;
    this.exportAbort = new AbortController();
    this.publish('Grabando pergamino…');
    try {
      return await recordRealtimeWebm({
        canvas: this.canvas,
        durationSec: this.timeline.totalDuration,
        fps: 30,
        bitsPerSecond: 4_500_000,
        signal: this.exportAbort.signal,
        draw: (time) => {
          this.time = time;
          this.draw();
        },
        onProgress: (ratio) => this.publish('Grabando pergamino…', ratio),
      });
    } finally {
      this.exporting = false;
      this.restart();
    }
  }

  async exportGif(scale: number): Promise<Blob> {
    if (!this.tournament) throw new Error('No hay un cuadro para exportar.');
    const tournament = this.tournament;
    const timeline = this.timeline;
    const fps = 14;
    const frameCount = Math.ceil(timeline.totalDuration * fps);
    if (frameCount > 900) {
      throw new Error(`El GIF tendría ${frameCount} fotogramas. Baja la resolución antes de exportar.`);
    }
    const width = Math.round(this.canvas.width * scale);
    const height = Math.round(this.canvas.height * scale);
    this.restart();
    this.exporting = true;
    this.exportAbort = new AbortController();
    this.publish('Compilando el GIF…');
    try {
      return await encodePaletteGif({
        width,
        height,
        delayCs: Math.round(100 / fps),
        durationSec: timeline.totalDuration,
        frameCount,
        signal: this.exportAbort.signal,
        drawFrame: (ctx, time) => renderFrameAtTime(ctx, width, height, tournament, timeline, time),
        onProgress: (ratio) => this.publish('Compilando el GIF…', ratio),
      });
    } finally {
      this.exporting = false;
      this.draw();
      this.publish();
    }
  }

  dispose(): void {
    this.exportAbort?.abort();
    cancelAnimationFrame(this.raf);
  }

  private loop(now: number): void {
    if (!this.playing) return;
    const delta = (now - this.lastTick) / 1000;
    this.lastTick = now;
    this.time += delta;
    if (this.time >= this.timeline.totalDuration) {
      this.time = this.timeline.totalDuration;
      this.draw();
      this.playing = false;
      this.publish();
      return;
    }
    this.draw();
    this.publish();
    this.raf = requestAnimationFrame((frame) => this.loop(frame));
  }

  private draw(): void {
    if (!this.tournament) return;
    this.label = renderFrameAtTime(
      this.context,
      this.canvas.width,
      this.canvas.height,
      this.tournament,
      this.timeline,
      this.time,
    );
  }

  private publish(message = '', progress = 0): void {
    this.onPlayback({
      time: this.time,
      duration: this.timeline.totalDuration,
      playing: this.playing,
      exporting: this.exporting,
      progress: Math.round(progress * 100),
      message,
      label: this.label,
    });
  }
}
