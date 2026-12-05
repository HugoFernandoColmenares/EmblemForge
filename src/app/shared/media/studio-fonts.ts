const CANVAS_FONTS: readonly { family: string; weight: string; style: string; url: string }[] = [
  { family: 'Bebas Neue', weight: '400', style: 'normal', url: '/fonts/f2.woff2' },
  { family: 'EB Garamond', weight: '500', style: 'italic', url: '/fonts/f15.woff2' },
  { family: 'EB Garamond', weight: '500', style: 'normal', url: '/fonts/f22.woff2' },
  { family: 'EB Garamond', weight: '700', style: 'normal', url: '/fonts/f22.woff2' },
  { family: 'IM Fell English', weight: '400', style: 'italic', url: '/fonts/f30.woff2' },
  { family: 'IM Fell English', weight: '400', style: 'normal', url: '/fonts/f31.woff2' },
  { family: 'Montserrat', weight: '700', style: 'normal', url: '/fonts/f36.woff2' },
  { family: 'Russo One', weight: '400', style: 'normal', url: '/fonts/f49.woff2' },
];

let loading: Promise<void> | null = null;

/** Canvas families stay out of the first stylesheet and load when a studio opens. */
export function loadCanvasFonts(): Promise<void> {
  if (loading) return loading;
  if (typeof FontFace === 'undefined' || typeof document === 'undefined') return Promise.resolve();
  loading = Promise.all(CANVAS_FONTS.map(async (face) => {
    const font = new FontFace(face.family, `url(${face.url})`, { weight: face.weight, style: face.style });
    await font.load();
    document.fonts.add(font);
  })).then(() => undefined);
  return loading;
}
