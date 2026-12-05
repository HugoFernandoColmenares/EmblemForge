import { describe, expect, it } from 'vitest';
import { assertEmblemFileMeta, assertEmblemPixels } from './emblem-file';

describe('assertEmblemFileMeta', () => {
  it('rejects SVG uploads', () => {
    const file = new File(['<svg></svg>'], 'mark.svg', { type: 'image/svg+xml' });
    expect(() => assertEmblemFileMeta(file)).toThrow(/SVG/);
  });

  it('rejects an empty file', () => {
    const file = new File([], 'mark.png', { type: 'image/png' });
    expect(() => assertEmblemFileMeta(file)).toThrow(/vacío/);
  });
});

describe('assertEmblemPixels', () => {
  it('rejects oversized images', () => {
    expect(() => assertEmblemPixels(5000, 32)).toThrow(/4096/);
  });
});
