const ALLOWED_TYPES = new Set(['image/png', 'image/webp']);
const MAX_BYTES = 4 * 1024 * 1024;
const MIN_EDGE = 8;
const MAX_EDGE = 4096;

export function assertEmblemFileMeta(file: File): void {
  const namedOk = /\.(png|webp)$/i.test(file.name);
  if (file.type && !ALLOWED_TYPES.has(file.type) && !namedOk) {
    throw new Error('Usa un PNG o WebP. El SVG no se admite.');
  }
  if (!file.type && !namedOk) {
    throw new Error('Usa un PNG o WebP. El SVG no se admite.');
  }
  if (file.size === 0) {
    throw new Error('El archivo está vacío.');
  }
  if (file.size > MAX_BYTES) {
    throw new Error('El archivo supera 4 MB.');
  }
}

export function assertEmblemPixels(width: number, height: number): void {
  if (width < MIN_EDGE || height < MIN_EDGE) {
    throw new Error('La imagen es demasiado pequeña (mínimo 8 px).');
  }
  if (width > MAX_EDGE || height > MAX_EDGE) {
    throw new Error('La imagen supera 4096 px por lado.');
  }
}
