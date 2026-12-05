import type { RealtimeWebmRequest, SteppedWebmRequest } from '@core/interfaces/export.interface';

function pickMime(bitsPerSecond: number): { mimeType: string; bitsPerSecond: number } {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Este navegador no puede exportar vídeo WebM.');
  }
  const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mimeType = candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate)) ?? 'video/webm';
  return { mimeType, bitsPerSecond };
}

function record(canvas: HTMLCanvasElement, mimeType: string, bitsPerSecond: number, signal: AbortSignal | undefined, pump: (stop: () => void) => void): Promise<Blob> {
  if (!canvas.captureStream) {
    throw new Error('Este navegador no puede capturar el lienzo.');
  }
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitsPerSecond });
  const chunks: Blob[] = [];
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (callback: () => void): void => {
      if (settled) return;
      settled = true;
      stream.getTracks().forEach((track) => track.stop());
      callback();
    };
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onerror = () => finish(() => reject(new Error('No se pudo grabar el vídeo.')));
    recorder.onstop = () => finish(() => resolve(new Blob(chunks, { type: mimeType })));
    signal?.addEventListener('abort', () => {
      if (recorder.state !== 'inactive') recorder.stop();
      finish(() => reject(new DOMException('Exportación cancelada.', 'AbortError')));
    }, { once: true });
    recorder.start();
    pump(() => {
      if (recorder.state !== 'inactive') recorder.stop();
    });
  });
}

export function recordSteppedWebm(request: SteppedWebmRequest): Promise<Blob> {
  const { mimeType, bitsPerSecond } = pickMime(request.bitsPerSecond);
  const totalFrames = Math.max(1, Math.ceil(request.durationSec * request.fps));
  let frame = 0;
  return record(request.canvas, mimeType, bitsPerSecond, request.signal, (stop) => {
    const step = (): void => {
      if (request.signal?.aborted) return;
      if (frame > totalFrames) {
        stop();
        return;
      }
      request.draw((frame / totalFrames) * request.durationSec);
      request.onProgress?.(frame / totalFrames);
      frame += 1;
      setTimeout(step, 1000 / request.fps);
    };
    step();
  });
}

export function recordRealtimeWebm(request: RealtimeWebmRequest): Promise<Blob> {
  const { mimeType, bitsPerSecond } = pickMime(request.bitsPerSecond);
  const totalMs = request.durationSec * 1000;
  return record(request.canvas, mimeType, bitsPerSecond, request.signal, (stop) => {
    const started = performance.now();
    const step = (now: number): void => {
      if (request.signal?.aborted) return;
      const elapsed = now - started;
      const time = Math.min(request.durationSec, elapsed / 1000);
      request.draw(time);
      request.onProgress?.(Math.min(1, elapsed / totalMs));
      if (elapsed < totalMs) requestAnimationFrame(step);
      else setTimeout(stop, 180);
    };
    requestAnimationFrame(step);
  });
}
