/// <reference lib="webworker" />
import { StreamingMedianGif } from '@shared/media/median-gif.encoder';
import { StreamingPaletteGif } from '@shared/media/palette-gif.encoder';

type Session = StreamingMedianGif | StreamingPaletteGif;

let session: Session | null = null;
let canvas: OffscreenCanvas | null = null;
let context: OffscreenCanvasRenderingContext2D | null = null;
let width = 0;
let height = 0;

function pixelsOf(bitmap: ImageBitmap): Uint8ClampedArray {
  if (!canvas || !context) throw new Error('El worker del GIF no está listo.');
  context.clearRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return context.getImageData(0, 0, width, height).data;
}

self.onmessage = (event: MessageEvent): void => {
  const message = event.data as {
    type: string;
    mode?: 'median' | 'palette';
    width?: number;
    height?: number;
    delayCs?: number;
    bitmap?: ImageBitmap;
    ratio?: number;
  };
  try {
    if (message.type === 'open') {
      width = message.width ?? 0;
      height = message.height ?? 0;
      canvas = new OffscreenCanvas(width, height);
      context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('OffscreenCanvas no está disponible.');
      session = message.mode === 'palette'
        ? new StreamingPaletteGif(width, height, message.delayCs ?? 7)
        : new StreamingMedianGif(width, height, message.delayCs ?? 7);
      self.postMessage({ type: 'ack' });
      return;
    }
    if (!session) throw new Error('El worker del GIF no está listo.');
    if (message.type === 'sample' && message.bitmap && session instanceof StreamingMedianGif) {
      session.sample(pixelsOf(message.bitmap));
      self.postMessage({ type: 'ack' });
      return;
    }
    if (message.type === 'seal' && session instanceof StreamingMedianGif) {
      session.seal();
      self.postMessage({ type: 'ack' });
      return;
    }
    if (message.type === 'frame' && message.bitmap) {
      session.addFrame(pixelsOf(message.bitmap));
      self.postMessage({ type: 'progress', ratio: message.ratio ?? 0 });
      self.postMessage({ type: 'ack' });
      return;
    }
    if (message.type === 'finish') {
      const bytes = session.toBytes();
      session = null;
      self.postMessage({ type: 'done', bytes }, [bytes.buffer]);
    }
  } catch (error) {
    self.postMessage({ type: 'error', message: error instanceof Error ? error.message : 'No se pudo codificar el GIF.' });
  }
};
