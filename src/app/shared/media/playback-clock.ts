/** Starts a frame loop only while `playing` is true, so a paused studio does not burn frames. */
export class PlaybackClock {
  playing: boolean;
  private raf = 0;
  private last = 0;

  constructor(
    reducedMotion: boolean,
    private readonly onTick: (deltaSec: number) => void,
    startPlaying = !reducedMotion,
  ) {
    this.playing = startPlaying;
  }

  start(): void {
    if (this.raf || !this.playing) return;
    this.last = performance.now();
    const step = (now: number): void => {
      this.raf = 0;
      if (!this.playing) return;
      const delta = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.onTick(delta);
      if (this.playing) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
}
