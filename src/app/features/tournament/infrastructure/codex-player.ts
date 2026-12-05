import type { CodexPlaybackSnapshot } from '@features/tournament/domain/codex.interface';
import type { Tournament } from '@features/tournament/domain/tournament.interface';
import type { ParchmentRenderer } from '@features/tournament/infrastructure/parchment-renderer';
import { encodeCanvasGif } from '@shared/media/gif-encode-job';
import { ExportJob } from '@shared/media/export-job';
import { PlaybackClock } from '@shared/media/playback-clock';
import { recordRealtimeWebm } from '@shared/media/webm-recorder';
import { buildTimeline, clampBeat, DEFAULT_BEAT } from '@features/tournament/infrastructure/codex-timeline';
import { renderFrameAtTime } from '@features/tournament/infrastructure/codex-scenes';

export class CodexPlayer {
  private tournament: Tournament | null = null;
  private beat = DEFAULT_BEAT;
  private timeline = buildTimeline({ titulo: '', rondas: [{ nombre: 'Final', combates: [{ izquierda: '—', derecha: '—' }] }] });
  private time = 0;
  private exporting = false;
  private label = 'Vista previa';
  private exportJob: ExportJob | null = null;
  private readonly context: CanvasRenderingContext2D;
  private readonly clock: PlaybackClock;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onPlayback: (snapshot: CodexPlaybackSnapshot) => void,
    private readonly renderFrame: ParchmentRenderer = renderFrameAtTime,
    reducedMotion = false,
    beat = DEFAULT_BEAT,
  ) {
    this.beat = clampBeat(beat);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D no disponible.');
    this.context = context;
    this.clock = new PlaybackClock(reducedMotion, (delta) => this.advance(delta), false);
  }

  setTournament(tournament: Tournament, resetTime = true): void {
    this.tournament = tournament;
    this.timeline = buildTimeline(tournament, this.beat);
    this.time = resetTime ? 0 : Math.min(this.time, this.timeline.totalDuration);
    if (resetTime) {
      this.clock.playing = false;
      this.clock.stop();
    }
    this.draw();
    this.publish();
    void document.fonts?.ready.then(() => {
      if (!this.exporting) this.draw();
    });
  }

  setBeat(beat: number): void {
    this.beat = clampBeat(beat);
    if (!this.tournament) return;
    this.timeline = buildTimeline(this.tournament, this.beat);
    this.time = 0;
    this.clock.playing = false;
    this.clock.stop();
    this.draw();
    this.publish();
  }

  toggle(): void {
    if (this.exporting || !this.tournament) return;
    if (this.clock.playing) {
      this.clock.playing = false;
      this.clock.stop();
      this.publish();
      return;
    }
    if (this.time >= this.timeline.totalDuration) this.time = 0;
    this.clock.playing = true;
    this.clock.start();
    this.publish();
  }

  restart(): void {
    this.clock.playing = false;
    this.clock.stop();
    this.time = 0;
    this.draw();
    this.publish();
  }

  seek(time: number): void {
    this.clock.playing = false;
    this.clock.stop();
    this.time = Math.max(0, Math.min(this.timeline.totalDuration, time));
    this.draw();
    this.publish();
  }

  async exportVideo(): Promise<Blob> {
    if (!this.tournament) throw new Error('No hay un cuadro para exportar.');
    this.restart();
    this.exporting = true;
    this.exportJob?.abort();
    this.exportJob = new ExportJob();
    this.publish('Grabando pergamino…');
    try {
      return await recordRealtimeWebm({
        canvas: this.canvas,
        durationSec: this.timeline.totalDuration,
        fps: 30,
        bitsPerSecond: 4_500_000,
        signal: this.exportJob.signal,
        draw: (time) => {
          this.time = time;
          this.draw();
        },
        onProgress: (ratio) => this.publish('Grabando pergamino…', ratio),
      });
    } finally {
      this.exporting = false;
      this.exportJob = null;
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
      throw new Error(`El GIF tendría ${frameCount} fotogramas. Baja la pausa entre lances o la resolución.`);
    }
    const width = Math.round(this.canvas.width * scale);
    const height = Math.round(this.canvas.height * scale);
    const gifCanvas = document.createElement('canvas');
    gifCanvas.width = width;
    gifCanvas.height = height;
    const gifContext = gifCanvas.getContext('2d', { willReadFrequently: true });
    if (!gifContext) throw new Error('No se pudo preparar el GIF.');
    this.restart();
    this.exporting = true;
    this.exportJob?.abort();
    this.exportJob = new ExportJob();
    this.publish('Compilando el GIF…');
    const delayCs = Math.round(100 / fps);
    const framesPerSecond = 100 / Math.max(1, delayCs);
    try {
      return await encodeCanvasGif({
        mode: 'palette',
        width,
        height,
        delayCs,
        frameCount: frameCount + 1,
        signal: this.exportJob.signal,
        source: gifCanvas,
        draw: (frame) => {
          const time = Math.min(timeline.totalDuration, frame / framesPerSecond);
          this.renderFrame(gifContext, width, height, tournament, timeline, time);
        },
        onProgress: (ratio) => this.publish('Compilando el GIF…', ratio),
      });
    } finally {
      this.exporting = false;
      this.exportJob = null;
      this.draw();
      this.publish();
    }
  }

  dispose(): void {
    this.exportJob?.abort();
    this.clock.stop();
  }

  private advance(delta: number): void {
    if (!this.clock.playing || this.exporting) return;
    this.time += delta;
    if (this.time >= this.timeline.totalDuration) {
      this.time = this.timeline.totalDuration;
      this.draw();
      this.clock.playing = false;
      this.clock.stop();
      this.publish();
      return;
    }
    this.draw();
    this.publish();
  }

  private draw(): void {
    if (!this.tournament) return;
    this.label = this.renderFrame(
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
      playing: this.clock.playing,
      exporting: this.exporting,
      progress: Math.round(progress * 100),
      message,
      label: this.label,
    });
  }
}
