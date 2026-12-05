import type { PaletteGifRequest } from '@shared/media/export.interface';

const CODEX_SWATCHES = [
  '#241811', '#382519', '#4c3627', '#6a4d34', '#8b6a46', '#b6945d', '#c4a46d', '#d3b884',
  '#dfc89f', '#e7d4af', '#f1e3c4', '#f7ebd2', '#fff3cf', '#fff8e8', '#94251c', '#a82b20',
  '#b93428', '#731b14', '#c89333', '#d8a647', '#e8bc62', '#2d4754', '#3f5f6e', '#e7dfd0',
  '#d6cbb8', '#5e4631', '#a08150', '#eddab6', '#c9b081', '#85241b', '#b88428', '#f5e1cf',
  '#bfa16f', '#9a7a4b', '#412c1f', '#2f1f16', '#f0dcba', '#e4cca0', '#d0b37e', '#7f5e39',
];

function buildPalette(): Uint8Array {
  const palette = new Uint8Array(256 * 3);
  const levels = [0, 51, 102, 153, 204, 255];
  let index = 0;
  for (const red of levels) {
    for (const green of levels) {
      for (const blue of levels) {
        palette[index++] = red;
        palette[index++] = green;
        palette[index++] = blue;
      }
    }
  }
  for (const hex of CODEX_SWATCHES) {
    const value = Number.parseInt(hex.slice(1), 16);
    palette[index++] = (value >> 16) & 0xff;
    palette[index++] = (value >> 8) & 0xff;
    palette[index++] = value & 0xff;
  }
  return palette;
}

function buildLut(palette: Uint8Array): Uint8Array {
  const lut = new Uint8Array(32768);
  for (let red5 = 0; red5 < 32; red5++) {
    for (let green5 = 0; green5 < 32; green5++) {
      for (let blue5 = 0; blue5 < 32; blue5++) {
        const red = (red5 << 3) | 4;
        const green = (green5 << 3) | 4;
        const blue = (blue5 << 3) | 4;
        let best = 0;
        let bestDistance = Number.POSITIVE_INFINITY;
        for (let color = 0; color < 256; color++) {
          const offset = color * 3;
          const dr = red - (palette[offset] ?? 0);
          const dg = green - (palette[offset + 1] ?? 0);
          const db = blue - (palette[offset + 2] ?? 0);
          const distance = dr * dr + dg * dg + db * db;
          if (distance < bestDistance) {
            bestDistance = distance;
            best = color;
          }
        }
        lut[(red5 << 10) | (green5 << 5) | blue5] = best;
      }
    }
  }
  return lut;
}

/** Fixed parchment palette. Each frame is indexed and discarded. */
export class StreamingPaletteGif {
  private readonly lut: Uint8Array;
  private readonly bytes: number[] = [];
  private readonly indexed: Uint8Array;
  private sealed = false;

  constructor(
    private readonly width: number,
    private readonly height: number,
    private readonly delayCs: number,
  ) {
    const palette = buildPalette();
    this.lut = buildLut(palette);
    this.indexed = new Uint8Array(width * height);
    const write = (value: number): void => {
      this.bytes.push(value & 0xff);
    };
    const writeShort = (value: number): void => {
      write(value);
      write(value >> 8);
    };
    const writeString = (value: string): void => {
      for (let index = 0; index < value.length; index++) write(value.charCodeAt(index));
    };
    writeString('GIF89a');
    writeShort(width);
    writeShort(height);
    write(0xf7);
    write(0);
    write(0);
    for (let index = 0; index < palette.length; index++) write(palette[index] ?? 0);
    write(0x21);
    write(0xff);
    write(0x0b);
    writeString('NETSCAPE2.0');
    write(0x03);
    write(0x01);
    writeShort(0);
    write(0);
    this.sealed = true;
  }

  addFrame(image: Uint8ClampedArray): void {
    if (!this.sealed) throw new Error('La paleta del GIF todavía no está lista.');
    for (let pixel = 0, source = 0; pixel < this.indexed.length; pixel++, source += 4) {
      const red = (image[source] ?? 0) >> 3;
      const green = (image[source + 1] ?? 0) >> 3;
      const blue = (image[source + 2] ?? 0) >> 3;
      this.indexed[pixel] = this.lut[(red << 10) | (green << 5) | blue] ?? 0;
    }
    const write = (value: number): void => {
      this.bytes.push(value & 0xff);
    };
    const writeShort = (value: number): void => {
      write(value);
      write(value >> 8);
    };
    writeGraphic(write, writeShort, this.delayCs);
    writeImage(write, writeShort, this.width, this.height);
    writeLzw(this.bytes, new Uint16Array(4096 * 256), this.indexed);
  }

  toBytes(): Uint8Array {
    this.bytes.push(0x3b);
    return Uint8Array.from(this.bytes);
  }
}

export async function encodePaletteGif(request: PaletteGifRequest): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = request.width;
  canvas.height = request.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('No se pudo preparar el lienzo del GIF.');
  const stream = new StreamingPaletteGif(request.width, request.height, request.delayCs);
  for (let frame = 0; frame <= request.frameCount; frame++) {
    if (request.signal?.aborted) throw new DOMException('Exportación cancelada.', 'AbortError');
    const framesPerSecond = 100 / Math.max(1, request.delayCs);
    const time = Math.min(request.durationSec, frame / framesPerSecond);
    request.drawFrame(context, time);
    stream.addFrame(context.getImageData(0, 0, request.width, request.height).data);
    request.onProgress?.(frame / request.frameCount);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  const encoded = stream.toBytes();
  const copy = new Uint8Array(encoded.byteLength);
  copy.set(encoded);
  return new Blob([copy.buffer], { type: 'image/gif' });
}

function writeGraphic(write: (value: number) => void, writeShort: (value: number) => void, delayCs: number): void {
  write(0x21);
  write(0xf9);
  write(0x04);
  write(0x04);
  writeShort(delayCs);
  write(0);
  write(0);
}

function writeImage(write: (value: number) => void, writeShort: (value: number) => void, width: number, height: number): void {
  write(0x2c);
  writeShort(0);
  writeShort(0);
  writeShort(width);
  writeShort(height);
  write(0);
  write(8);
}

function writeLzw(bytes: number[], table: Uint16Array, pixels: Uint8Array): void {
  table.fill(0);
  const clearCode = 256;
  const eoiCode = 257;
  let nextCode = 258;
  let codeSize = 9;
  let bitBuffer = 0;
  let bitCount = 0;
  const block: number[] = [];
  const write = (value: number): void => {
    bytes.push(value & 0xff);
  };
  const flush = (): void => {
    if (block.length === 0) return;
    write(block.length);
    for (const value of block) write(value);
    block.length = 0;
  };
  const emit = (code: number): void => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      block.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
      if (block.length === 255) flush();
    }
  };

  emit(clearCode);
  let prefix = pixels[0] ?? 0;
  for (let index = 1; index < pixels.length; index++) {
    const color = pixels[index] ?? 0;
    const key = (prefix << 8) | color;
    const entry = table[key] ?? 0;
    if (entry !== 0) {
      prefix = entry;
      continue;
    }
    emit(prefix);
    if (nextCode < 4096) {
      table[key] = nextCode++;
      if (nextCode === 1 << codeSize && codeSize < 12) codeSize++;
    } else {
      emit(clearCode);
      table.fill(0);
      nextCode = 258;
      codeSize = 9;
    }
    prefix = color;
  }
  emit(prefix);
  emit(eoiCode);
  if (bitCount > 0) block.push(bitBuffer & 0xff);
  flush();
  write(0);
}
