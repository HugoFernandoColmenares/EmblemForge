import { StreamingMedianGif } from '@shared/media/median-gif.encoder';
import { StreamingPaletteGif } from '@shared/media/palette-gif.encoder';

export interface GifCapture {
  readonly mode: 'median' | 'palette';
  readonly width: number;
  readonly height: number;
  readonly delayCs: number;
  readonly frameCount: number;
  readonly signal: AbortSignal;
  readonly source: HTMLCanvasElement;
  readonly draw: (frame: number) => void;
  readonly onProgress?: (ratio: number) => void;
}

function gifBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: 'image/gif' });
}

function abortError(): DOMException {
  return new DOMException('Exportación cancelada.', 'AbortError');
}

function readFrame(source: HTMLCanvasElement, width: number, height: number): Uint8ClampedArray {
  const context = source.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('No se pudo leer el fotograma.');
  return context.getImageData(0, 0, width, height).data;
}

async function encodeLocal(capture: GifCapture): Promise<Blob> {
  if (capture.mode === 'palette') {
    const stream = new StreamingPaletteGif(capture.width, capture.height, capture.delayCs);
    for (let frame = 0; frame < capture.frameCount; frame++) {
      if (capture.signal.aborted) throw abortError();
      capture.draw(frame);
      stream.addFrame(readFrame(capture.source, capture.width, capture.height));
      capture.onProgress?.((frame + 1) / capture.frameCount);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    return gifBlob(stream.toBytes());
  }
  const stream = new StreamingMedianGif(capture.width, capture.height, capture.delayCs);
  for (let frame = 0; frame < capture.frameCount; frame++) {
    if (capture.signal.aborted) throw abortError();
    capture.draw(frame);
    stream.sample(readFrame(capture.source, capture.width, capture.height));
  }
  stream.seal();
  for (let frame = 0; frame < capture.frameCount; frame++) {
    if (capture.signal.aborted) throw abortError();
    capture.draw(frame);
    stream.addFrame(readFrame(capture.source, capture.width, capture.height));
    capture.onProgress?.((frame + 1) / capture.frameCount);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return gifBlob(stream.toBytes());
}

function workerAvailable(): boolean {
  return typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function';
}

async function encodeInWorker(capture: GifCapture): Promise<Blob> {
  const worker = new Worker(new URL('./gif.worker.ts', import.meta.url), { type: 'module' });
  const signal = capture.signal;
  const fail = (error: unknown): never => {
    worker.terminate();
    throw error;
  };
  const send = (message: Record<string, unknown>, transfer: Transferable[] = []): Promise<void> => new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(abortError());
      return;
    }
    const onMessage = (event: MessageEvent): void => {
      const data = event.data as { type?: string; message?: string; ratio?: number };
      if (data.type === 'progress') capture.onProgress?.(data.ratio ?? 0);
      if (data.type === 'error') {
        worker.removeEventListener('message', onMessage);
        reject(new Error(data.message ?? 'No se pudo codificar el GIF.'));
      }
      if (data.type === 'ack') {
        worker.removeEventListener('message', onMessage);
        resolve();
      }
    };
    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', () => {
      worker.removeEventListener('message', onMessage);
      reject(new Error('El worker del GIF se detuvo.'));
    }, { once: true });
    worker.postMessage(message, transfer);
  });

  try {
    await send({ type: 'open', mode: capture.mode, width: capture.width, height: capture.height, delayCs: capture.delayCs });
    if (capture.mode === 'median') {
      for (let frame = 0; frame < capture.frameCount; frame++) {
        if (signal.aborted) fail(abortError());
        capture.draw(frame);
        const bitmap = await createImageBitmap(capture.source);
        await send({ type: 'sample', bitmap }, [bitmap]);
      }
      await send({ type: 'seal' });
    }
    for (let frame = 0; frame < capture.frameCount; frame++) {
      if (signal.aborted) fail(abortError());
      capture.draw(frame);
      const bitmap = await createImageBitmap(capture.source);
      await send({ type: 'frame', bitmap, ratio: (frame + 1) / capture.frameCount }, [bitmap]);
    }
    const bytes = await new Promise<Uint8Array>((resolve, reject) => {
      const onMessage = (event: MessageEvent): void => {
        const data = event.data as { type?: string; message?: string; bytes?: Uint8Array };
        if (data.type === 'error') {
          worker.removeEventListener('message', onMessage);
          reject(new Error(data.message ?? 'No se pudo codificar el GIF.'));
        }
        if (data.type === 'done' && data.bytes) {
          worker.removeEventListener('message', onMessage);
          resolve(data.bytes);
        }
      };
      worker.addEventListener('message', onMessage);
      worker.postMessage({ type: 'finish' });
    });
    worker.terminate();
    return gifBlob(bytes);
  } catch (error) {
    worker.terminate();
    throw error;
  }
}

/** Streams frames into a GIF. Uses a worker and OffscreenCanvas when the browser allows it. */
export async function encodeCanvasGif(capture: GifCapture): Promise<Blob> {
  if (!workerAvailable()) return encodeLocal(capture);
  try {
    return await encodeInWorker(capture);
  } catch (error) {
    if (capture.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) throw abortError();
    return encodeLocal(capture);
  }
}
