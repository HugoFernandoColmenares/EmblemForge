import { PARCHMENT_PALETTE } from '@features/tournament/domain/tournament.data';
import { easeOutCubic } from '@shared/util/easing';
import { prefersReducedMotion } from '@shared/util/dom-value';
import { drawNameBanner, drawParchmentBase, drawTreatiseBorder } from '@features/tournament/infrastructure/parchment-primitives';

interface NameSlot {
  readonly x: number;
  readonly y: number;
  readonly font: number;
  readonly maxWidth: number;
}

const INK_ON_BLACK = '#f6ecd4';
const FIRE = '#ffb03a';
const EMBER = '#9e2a20';

export function drawRollCall(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  roster: readonly string[],
  nameIndex: number,
  progress: number,
): void {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);
  drawSettled(ctx, width, height, roster, nameIndex, INK_ON_BLACK);
  const place = places(roster.length, width, height)[nameIndex];
  if (place) drawFireSweep(ctx, width, roster[nameIndex] ?? '', place, progress);
}

export function drawTitleCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  roster: readonly string[],
  title: string,
  progress: number,
): void {
  const reveal = easeOutCubic(Math.min(1, progress));
  drawParchmentBase(ctx, width, height);
  drawSettled(ctx, width, height, roster, roster.length, PARCHMENT_PALETTE.ink);
  const plateW = width * 0.72;
  const plateH = height * 0.24;
  ctx.save();
  ctx.globalAlpha = 0.92 * reveal;
  ctx.fillStyle = PARCHMENT_PALETTE.vellumLight;
  ctx.fillRect(width / 2 - plateW / 2, height / 2 - plateH / 2, plateW, plateH);
  ctx.strokeStyle = PARCHMENT_PALETTE.gold;
  ctx.lineWidth = Math.max(2, width * 0.003);
  ctx.strokeRect(width / 2 - plateW / 2, height / 2 - plateH / 2, plateW, plateH);
  ctx.restore();
  drawNameBanner(ctx, title || 'Torneo', width / 2, height * (0.5 + (1 - reveal) * 0.08), plateW * 0.9, plateH * 0.62, {
    bg: '#fff4d4',
    border: PARCHMENT_PALETTE.ink,
    accent: PARCHMENT_PALETTE.crimson,
    textColor: PARCHMENT_PALETTE.crimson,
    alpha: reveal,
    scale: 0.9 + 0.1 * reveal,
  });
  drawTreatiseBorder(ctx, width, height, 'Título del pergamino');
}

function drawFireSweep(
  ctx: CanvasRenderingContext2D,
  width: number,
  name: string,
  place: NameSlot,
  progress: number,
): void {
  const reduced = prefersReducedMotion();
  const eased = reduced ? Math.min(1, progress * 2) : easeOutCubic(Math.min(1, progress));
  const measured = Math.min(place.maxWidth, measureName(ctx, name, place.font) + place.font * 0.2);
  const startX = width * 0.08;
  const x = reduced ? place.x : startX + (place.x - startX) * eased;
  const tilt = reduced ? 0 : -0.14 * (1 - eased);
  const shown = Math.max(0.04, eased);

  ctx.save();
  ctx.translate(x, place.y);
  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.rect(-measured / 2, -place.font * 1.15, measured * shown, place.font * 2.3);
  ctx.clip();
  ctx.shadowColor = FIRE;
  ctx.shadowBlur = place.font * 0.45;
  inkName(ctx, name, 0, 0, place.maxWidth, place.font, INK_ON_BLACK);
  ctx.restore();

  const edge = x - measured / 2 + measured * shown;
  drawFlames(ctx, edge, place.y, place.font, 1 - eased * 0.25);
}

function drawFlames(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  font: number,
  alpha: number,
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = 'rgba(158, 42, 20, 0.85)';
  ctx.fillRect(x - font * 1.35, y - font * 0.08, font * 1.35, font * 0.16);
  for (let tongue = 0; tongue < 7; tongue += 1) {
    const along = (tongue / 6) * font * 0.9 - font * 0.45;
    const rise = font * (0.35 + 0.7 * Math.abs(Math.sin(tongue * 1.2 + 0.4)));
    ctx.fillStyle = tongue % 2 === 0 ? EMBER : FIRE;
    ctx.beginPath();
    ctx.moveTo(x - font * 0.05, y + along);
    ctx.quadraticCurveTo(x + font * 0.22, y + along - rise * 0.45, x + font * 0.08, y + along - rise);
    ctx.quadraticCurveTo(x + font * 0.28, y + along - rise * 0.2, x + font * 0.02, y + along + font * 0.08);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#fff6df';
  ctx.fillRect(x - 1, y - font * 0.42, 2, font * 0.84);
  ctx.restore();
}

function drawSettled(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  roster: readonly string[],
  count: number,
  color: string,
): void {
  const slots = places(roster.length, width, height);
  for (let index = 0; index < count && index < roster.length; index += 1) {
    const place = slots[index];
    if (!place) continue;
    inkName(ctx, roster[index] ?? '', place.x, place.y, place.maxWidth, place.font, color);
  }
}

function measureName(ctx: CanvasRenderingContext2D, name: string, fontSize: number): number {
  ctx.save();
  ctx.font = `700 ${fontSize}px "Cinzel", Georgia, serif`;
  const width = ctx.measureText(name).width;
  ctx.restore();
  return width;
}

function inkName(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number,
  color: string,
): void {
  let size = fontSize;
  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${size}px "Cinzel", Georgia, serif`;
  while (ctx.measureText(name).width > maxWidth && size > 12) {
    size -= 1;
    ctx.font = `700 ${size}px "Cinzel", Georgia, serif`;
  }
  ctx.fillText(name, x, y);
  ctx.restore();
}

function places(count: number, width: number, height: number): readonly NameSlot[] {
  const cols = count > 18 ? 3 : count > 8 ? 2 : 1;
  const rows = Math.max(1, Math.ceil(count / cols));
  const top = height * 0.18;
  const rowH = (height * 0.7) / rows;
  const colW = (width * 0.84) / cols;
  const left = width * 0.08;
  const font = Math.max(16, Math.min(rowH * 0.42, width * 0.042));
  return Array.from({ length: count }, (_, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    return {
      x: left + colW * col + colW / 2,
      y: top + rowH * row + rowH * 0.55,
      font,
      maxWidth: colW * 0.92,
    };
  });
}
