import * as THREE from 'three';
import { FORGE_ASPECT_METRICS } from '@core/data/forge.data';
import type { ForgeAnimationTarget, ForgeEmblemResources } from '@core/interfaces/forge-rig.interface';
import type { ForgePlaybackSnapshot, ForgeProject } from '@core/interfaces/forge.interface';
import { encodeMedianGif } from '@core/services/media/median-gif.encoder';
import { PlaybackClock } from '@core/services/media/playback-clock';
import { recordSteppedWebm } from '@core/services/media/webm-recorder';
import { updateForgeFrame } from '@core/services/forge/forge-animation';
import { drawForgeComposite } from '@core/services/forge/forge-composite';
import { assertEmblemFileMeta, assertEmblemPixels } from '@core/services/forge/emblem-file';
import { buildEmblemMeshes, createExampleShield, disposeEmblem, loadHtmlImage } from '@core/services/forge/forge-emblem';
import { ForgeParticles } from '@core/services/forge/forge-particles';
import { FLOOR_FRAGMENT, FLOOR_VERTEX } from '@core/services/forge/forge-shaders';

export class ForgeScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly baseCamera = new THREE.Vector3(0, 0.45, 6.4);
  private readonly emblem = new THREE.Group();
  private readonly particles: ForgeParticles;
  private readonly floorUniforms: {
    uTime: { value: number };
    uCrackProgress: { value: number };
    uCrackIntensity: { value: number };
    uMode: { value: number };
    uThemeColor: { value: THREE.Color };
  };
  private readonly target: ForgeAnimationTarget;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly glCanvas: HTMLCanvasElement;
  private project: ForgeProject;
  private image: HTMLImageElement | null = null;
  private resources: ForgeEmblemResources | null = null;
  private time = 0;
  private exporting = false;
  private disposed = false;
  private lastPublish = 0;
  private rebuildTimer = 0;
  private exportMessage = '';
  private exportProgress = 0;
  private exportAbort: AbortController | null = null;
  private readonly clock: PlaybackClock;

  constructor(
    preview: HTMLCanvasElement,
    project: ForgeProject,
    reducedMotion: boolean,
    private readonly onPlayback: (snapshot: ForgePlaybackSnapshot) => void,
  ) {
    const context = preview.getContext('2d');
    if (!context) throw new Error('Canvas 2D no disponible.');
    this.ctx = context;
    this.project = project;
    this.clock = new PlaybackClock(reducedMotion, (delta) => this.advance(delta));
    this.glCanvas = document.createElement('canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.glCanvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    this.camera.position.copy(this.baseCamera);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const key = new THREE.DirectionalLight(0xfff4e0, 1.35);
    key.position.set(3.5, 6, 4.5);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xff6b2b, 1.1);
    rim.position.set(-4, 2.5, -3);
    this.scene.add(rim);
    const impact = new THREE.PointLight(0xff5500, 0, 9);
    impact.position.set(0, -1.35, 0.4);
    this.scene.add(impact);
    this.floorUniforms = {
      uTime: { value: 0 },
      uCrackProgress: { value: 0 },
      uCrackIntensity: { value: project.crackIntensity },
      uMode: { value: 0 },
      uThemeColor: { value: new THREE.Color(0x0c0b10) },
    };
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 9.5),
      new THREE.ShaderMaterial({ uniforms: this.floorUniforms, transparent: true, vertexShader: FLOOR_VERTEX, fragmentShader: FLOOR_FRAGMENT }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.65;
    this.scene.add(floor);
    this.scene.add(this.emblem);
    this.particles = new ForgeParticles(this.scene);
    this.target = {
      emblem: this.emblem,
      emblemHeight: 2.4,
      camera: this.camera,
      baseCamera: this.baseCamera,
      impactLight: impact,
      floorTime: this.floorUniforms.uTime,
      floorProgress: this.floorUniforms.uCrackProgress,
      floorIntensity: this.floorUniforms.uCrackIntensity,
      floorMode: this.floorUniforms.uMode,
      floorColor: this.floorUniforms.uThemeColor.value,
      updateParticles: (time, burst, mode, fx) => this.particles.update(time, burst, mode, fx),
    };
    this.applyAspect();
    void this.useExample(false);
    void document.fonts.ready.then(() => {
      if (!this.disposed && !this.exporting) this.render(this.time);
    });
    this.lastPublish = performance.now();
    if (this.clock.playing) this.clock.start();
  }

  setProject(project: ForgeProject): void {
    const aspectChanged = project.aspect !== this.project.aspect;
    const materialChanged = project.depth !== this.project.depth || project.metalness !== this.project.metalness;
    this.project = project;
    if (this.time > project.duration) this.time = project.duration;
    if (aspectChanged) this.applyAspect();
    if (materialChanged) this.scheduleRebuild();
    if (!this.clock.playing && !this.exporting) this.render(this.time);
    this.publish(true);
  }

  async loadFile(file: File): Promise<void> {
    assertEmblemFileMeta(file);
    const url = URL.createObjectURL(file);
    try {
      const image = await loadHtmlImage(url);
      assertEmblemPixels(image.width, image.height);
      this.image = image;
      this.rebuild();
      this.restart();
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async useExample(play = true): Promise<void> {
    if (this.disposed) return;
    this.image = await createExampleShield();
    if (this.disposed) return;
    this.rebuild();
    this.time = 0;
    if (play) {
      this.clock.playing = true;
      this.clock.start();
    }
    this.render(0);
    this.publish(true);
  }

  toggle(): void {
    if (this.exporting) return;
    this.clock.playing = !this.clock.playing;
    if (this.clock.playing) this.clock.start();
    else this.clock.stop();
    this.publish(true);
  }

  restart(): void {
    if (this.exporting) return;
    this.time = 0;
    this.clock.playing = true;
    this.clock.start();
    this.render(0);
    this.publish(true);
  }

  seekRatio(ratio: number): void {
    if (this.exporting) return;
    this.clock.playing = false;
    this.clock.stop();
    this.time = Math.max(0, Math.min(1, ratio)) * this.project.duration;
    this.render(this.time);
    this.publish(true);
  }

  async exportVideo(): Promise<Blob> {
    return this.runExport(() => recordSteppedWebm({
      canvas: this.ctx.canvas,
      durationSec: this.project.duration,
      fps: 30,
      bitsPerSecond: 6_000_000,
      signal: this.exportAbort?.signal,
      draw: (time) => this.render(time),
      onProgress: (ratio) => this.report(ratio, 'Exportando vídeo…'),
    }));
  }

  async exportGif(): Promise<Blob> {
    const fps = 15;
    const total = Math.max(10, Math.round(this.project.duration * fps));
    if (total > 600) {
      throw new Error('El GIF superaría 600 fotogramas. Acorta la duración.');
    }
    const scale = Math.min(1, 560 / this.ctx.canvas.width);
    const width = Math.round(this.ctx.canvas.width * scale);
    const height = Math.round(this.ctx.canvas.height * scale);
    const gifCanvas = document.createElement('canvas');
    gifCanvas.width = width;
    gifCanvas.height = height;
    const gifCtx = gifCanvas.getContext('2d', { willReadFrequently: true });
    if (!gifCtx) throw new Error('No se pudo preparar el GIF.');
    this.beginExport();
    const frames: Uint8ClampedArray[] = [];
    try {
      for (let frame = 0; frame < total; frame++) {
        if (this.exportAbort?.signal.aborted) throw new DOMException('Exportación cancelada.', 'AbortError');
        this.render((frame / total) * this.project.duration);
        gifCtx.drawImage(this.ctx.canvas, 0, 0, width, height);
        frames.push(new Uint8ClampedArray(gifCtx.getImageData(0, 0, width, height).data));
        this.report((frame / total) * 0.4, `Capturando ${frame + 1} de ${total}`);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      return await encodeMedianGif({
        width,
        height,
        delayCs: Math.round(100 / fps),
        frames,
        signal: this.exportAbort?.signal,
        onProgress: (ratio) => this.report(0.4 + ratio * 0.6, 'Comprimiendo GIF…'),
      });
    } finally {
      this.finishExport();
    }
  }

  dispose(): void {
    this.disposed = true;
    this.exportAbort?.abort();
    this.clock.stop();
    window.clearTimeout(this.rebuildTimer);
    disposeEmblem(this.resources);
    this.particles.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private scheduleRebuild(): void {
    window.clearTimeout(this.rebuildTimer);
    this.rebuildTimer = window.setTimeout(() => this.rebuild(), 120);
  }

  private rebuild(): void {
    if (!this.image || this.disposed) return;
    this.resources = buildEmblemMeshes(
      this.emblem,
      this.image,
      this.image.width,
      this.image.height,
      this.project.depth,
      this.project.metalness,
      this.resources,
    );
    this.target.emblemHeight = this.resources.height;
    if (!this.clock.playing) this.render(this.time);
  }

  private applyAspect(): void {
    const metrics = FORGE_ASPECT_METRICS[this.project.aspect];
    this.ctx.canvas.width = metrics.width;
    this.ctx.canvas.height = metrics.height;
    this.renderer.setSize(metrics.width, metrics.height, false);
    this.camera.aspect = metrics.width / metrics.height;
    this.baseCamera.z = metrics.cameraZ;
    this.camera.updateProjectionMatrix();
  }

  private render(time: number): void {
    drawForgeComposite(this.ctx, this.glCanvas, this.project, time, (frameTime) => {
      updateForgeFrame(this.target, this.project, frameTime);
      this.renderer.render(this.scene, this.camera);
    });
  }

  private advance(delta: number): void {
    if (this.disposed || this.exporting) return;
    this.time += delta;
    if (this.time > this.project.duration) this.time = 0;
    this.render(this.time);
    const now = performance.now();
    if (now - this.lastPublish > 32) {
      this.lastPublish = now;
      this.publish(false);
    }
  }

  private beginExport(): void {
    this.exportAbort?.abort();
    this.exportAbort = new AbortController();
    this.exporting = true;
    this.clock.stop();
  }

  private async runExport(produce: () => Promise<Blob>): Promise<Blob> {
    this.beginExport();
    try {
      return await produce();
    } finally {
      this.finishExport();
    }
  }

  private finishExport(): void {
    this.exporting = false;
    this.exportMessage = '';
    this.exportProgress = 0;
    this.exportAbort = null;
    if (!this.disposed) {
      this.render(this.time);
      if (this.clock.playing) this.clock.start();
    }
    this.publish(true);
  }

  private report(ratio: number, message: string): void {
    this.exportProgress = Math.round(ratio * 100);
    this.exportMessage = message;
    this.publish(true);
  }

  private publish(force: boolean): void {
    if (!force && this.exporting) return;
    this.onPlayback({
      time: this.time,
      duration: this.project.duration,
      playing: this.clock.playing,
      exporting: this.exporting,
      progress: this.exportProgress,
      message: this.exportMessage,
    });
  }
}
