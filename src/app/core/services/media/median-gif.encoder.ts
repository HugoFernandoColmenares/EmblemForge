import type { MedianGifRequest, Rgb } from '@core/interfaces/export.interface';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function buildMedianCutPalette(samples: readonly Rgb[]): Uint8Array {
  const boxes: Rgb[][] = [samples.slice()];
  while (boxes.length < 256) {
    let bestIndex = -1;
    let bestRange = -1;
    let bestChannel = 0;
    for (let index = 0; index < boxes.length; index++) {
      const box = boxes[index] ?? [];
      if (box.length < 2) continue;
      let minR = 255;
      let maxR = 0;
      let minG = 255;
      let maxG = 0;
      let minB = 255;
      let maxB = 0;
      for (const color of box) {
        minR = Math.min(minR, color[0]);
        maxR = Math.max(maxR, color[0]);
        minG = Math.min(minG, color[1]);
        maxG = Math.max(maxG, color[1]);
        minB = Math.min(minB, color[2]);
        maxB = Math.max(maxB, color[2]);
      }
      const rangeR = maxR - minR;
      const rangeG = maxG - minG;
      const rangeB = maxB - minB;
      const range = Math.max(rangeR, rangeG, rangeB);
      if (range > bestRange) {
        bestRange = range;
        bestIndex = index;
        bestChannel = range === rangeR ? 0 : range === rangeG ? 1 : 2;
      }
    }
    if (bestIndex === -1 || bestRange === 0) break;
    const box = boxes.splice(bestIndex, 1)[0] ?? [];
    box.sort((left, right) => left[bestChannel] - right[bestChannel]);
    const mid = box.length >> 1;
    boxes.push(box.slice(0, mid), box.slice(mid));
  }

  const palette = new Uint8Array(256 * 3);
  for (let index = 0; index < 256; index++) {
    const box = boxes[index];
    if (!box || box.length === 0) continue;
    let red = 0;
    let green = 0;
    let blue = 0;
    for (const color of box) {
      red += color[0];
      green += color[1];
      blue += color[2];
    }
    palette[index * 3] = Math.round(red / box.length);
    palette[index * 3 + 1] = Math.round(green / box.length);
    palette[index * 3 + 2] = Math.round(blue / box.length);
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
        let bestDistance = 1e9;
        for (let index = 0; index < 256; index++) {
          const dr = red - (palette[index * 3] ?? 0);
          const dg = green - (palette[index * 3 + 1] ?? 0);
          const db = blue - (palette[index * 3 + 2] ?? 0);
          const distance = dr * dr + dg * dg + db * db;
          if (distance < bestDistance) {
            bestDistance = distance;
            best = index;
          }
        }
        lut[(red5 << 10) | (green5 << 5) | blue5] = best;
      }
    }
  }
  return lut;
}

function encodeLzw(indices: Uint8Array): Uint8Array {
  const out: number[] = [];
  const dict = new Int16Array(4096 * 256);
  dict.fill(-1);
  let codeSize = 9;
  let maxCode = 511;
  let nextCode = 258;
  let bitBuffer = 0;
  let bitCount = 0;
  let block: number[] = [];

  const writeBits = (code: number, size: number): void => {
    bitBuffer |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      block.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
      if (block.length === 255) {
        out.push(255, ...block);
        block = [];
      }
    }
  };

  writeBits(256, codeSize);
  let prefix = indices[0] ?? 0;
  for (let index = 1; index < indices.length; index++) {
    const color = indices[index] ?? 0;
    const key = (prefix << 8) | color;
    const found = dict[key] ?? -1;
    if (found !== -1) {
      prefix = found;
      continue;
    }
    writeBits(prefix, codeSize);
    if (nextCode < 4096) {
      dict[key] = nextCode++;
      if (nextCode > maxCode && codeSize < 12) {
        codeSize++;
        maxCode = (1 << codeSize) - 1;
      }
    } else {
      writeBits(256, codeSize);
      dict.fill(-1);
      codeSize = 9;
      maxCode = 511;
      nextCode = 258;
    }
    prefix = color;
  }
  writeBits(prefix, codeSize);
  writeBits(257, codeSize);
  if (bitCount > 0) block.push(bitBuffer & 0xff);
  if (block.length > 0) out.push(block.length, ...block);
  out.push(0);
  return new Uint8Array(out);
}

function le16(value: number): number[] {
  return [value & 0xff, (value >> 8) & 0xff];
}

export async function encodeMedianGif(request: MedianGifRequest): Promise<Blob> {
  const samples: Rgb[] = [];
  for (const frame of request.frames) {
    const step = Math.max(4, Math.floor(frame.length / 4 / 400)) * 4;
    for (let index = 0; index < frame.length; index += step) {
      samples.push([frame[index] ?? 0, frame[index + 1] ?? 0, frame[index + 2] ?? 0]);
    }
  }
  request.onProgress?.(0.45);
  await new Promise((resolve) => setTimeout(resolve, 0));

  const palette = buildMedianCutPalette(samples);
  const lut = buildLut(palette);
  const parts: Uint8Array[] = [];
  const push = (values: number[]): void => {
    parts.push(new Uint8Array(values));
  };
  push([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
  push([...le16(request.width), ...le16(request.height), 0xf7, 0x00, 0x00]);
  parts.push(palette);
  push([0x21, 0xff, 0x0b, 0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30, 0x03, 0x01, 0x00, 0x00, 0x00]);

  const indices = new Uint8Array(request.width * request.height);
  for (let frameIndex = 0; frameIndex < request.frames.length; frameIndex++) {
    if (request.signal?.aborted) throw new DOMException('Exportación cancelada.', 'AbortError');
    const rgba = request.frames[frameIndex] ?? new Uint8ClampedArray();
    for (let y = 0; y < request.height; y++) {
      const bayerRow = (y & 3) * 4;
      for (let x = 0; x < request.width; x++) {
        const pixel = y * request.width + x;
        const source = pixel * 4;
        const dither = ((BAYER[bayerRow + (x & 3)] ?? 0) - 7.5) * 1.4;
        const red = Math.max(0, Math.min(255, (rgba[source] ?? 0) + dither)) >> 3;
        const green = Math.max(0, Math.min(255, (rgba[source + 1] ?? 0) + dither)) >> 3;
        const blue = Math.max(0, Math.min(255, (rgba[source + 2] ?? 0) + dither)) >> 3;
        indices[pixel] = lut[(red << 10) | (green << 5) | blue] ?? 0;
      }
    }
    push([0x21, 0xf9, 0x04, 0x04, ...le16(request.delayCs), 0x00, 0x00]);
    push([0x2c, 0x00, 0x00, 0x00, 0x00, ...le16(request.width), ...le16(request.height), 0x00, 0x08]);
    parts.push(encodeLzw(indices));
    request.onProgress?.(0.45 + ((frameIndex + 1) / request.frames.length) * 0.55);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  push([0x3b]);
  return new Blob(parts as BlobPart[], { type: 'image/gif' });
}
