export type Rgb = readonly [number, number, number];

export interface SteppedWebmRequest {
  readonly canvas: HTMLCanvasElement;
  readonly durationSec: number;
  readonly fps: number;
  readonly bitsPerSecond: number;
  readonly draw: (timeSec: number) => void;
  readonly onProgress?: (ratio: number) => void;
  readonly signal?: AbortSignal;
}

export interface RealtimeWebmRequest {
  readonly canvas: HTMLCanvasElement;
  readonly durationSec: number;
  readonly fps: number;
  readonly bitsPerSecond: number;
  readonly draw: (timeSec: number) => void;
  readonly onProgress?: (ratio: number) => void;
  readonly signal?: AbortSignal;
}

export interface MedianGifRequest {
  readonly width: number;
  readonly height: number;
  readonly delayCs: number;
  readonly frames: readonly Uint8ClampedArray[];
  readonly onProgress?: (ratio: number) => void;
  readonly signal?: AbortSignal;
}

export interface PaletteGifRequest {
  readonly width: number;
  readonly height: number;
  readonly delayCs: number;
  readonly drawFrame: (context: CanvasRenderingContext2D, timeSec: number) => void;
  readonly frameCount: number;
  readonly durationSec: number;
  readonly onProgress?: (ratio: number) => void;
  readonly signal?: AbortSignal;
}
