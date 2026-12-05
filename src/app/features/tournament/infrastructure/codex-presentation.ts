import { PARCHMENT_PALETTE } from '@features/tournament/domain/tournament.data';
import { easeOutCubic } from '@shared/util/easing';
import { prefersReducedMotion } from '@shared/util/dom-value';
import { drawNameBanner, drawParchmentBase, drawTreatiseBorder } from '@features/tournament/infrastructure/parchment-primitives';

const CORNERS = [
  { ox: -0.12, oy: -0.08, tilt: -0.16 },
  { ox: 0.12, oy: -0.07, tilt: 0.15 },
  { ox: -0.1, oy: 0.09, tilt: 0.14 },
  { ox: 0.11, oy: 0.08, tilt: -0.17 },
] as const;

interface NameSlot {
  readonly x: number;
  readonly y: number;
  readonly font: number;
  readonly maxWidth: number;
}

export function drawRollCall(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  roster: readonly string[],
  nameIndex: number,
  progress: number,
): void {
  const slot = nameIndex % 3;
  withDutch(ctx, width, height, nameIndex, progress, () => {
    drawParchmentBase(ctx, width, height);
    drawSettled(ctx, width, height, roster, nameIndex);
    drawWaiting(ctx, width, height, roster, nameIndex + 1);
    const place = places(roster.length, width, height)[nameIndex];
    if (place) drawArrival(ctx, roster[nameIndex] ?? '', place, progress, slot);
    drawTreatiseBorder(ctx, width, height, 'Presentación de la liza');
  });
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
  withDutch(ctx, width, height, 0, progress, () => {
    drawParchmentBase(ctx, width, height);
    drawSettled(ctx, width, height, roster, roster.length);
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
    drawNameBanner(ctx, title || 'Torneo', width / 2, height / 2, plateW * 0.9, plateH * 0.62, {
      bg: '#fff4d4',
      border: PARCHMENT_PALETTE.ink,
      accent: PARCHMENT_PALETTE.crimson,
      textColor: PARCHMENT_PALETTE.crimson,
      alpha: reveal,
      scale: 0.84 + 0.16 * reveal,
    });
    drawTreatiseBorder(ctx, width, height, 'Título del pergamino');
  });
}

function withDutch(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  index: number,
  progress: number,
  paint: () => void,
): void {
  const corner = CORNERS[index % CORNERS.length] ?? CORNERS[0];
  const reduced = prefersReducedMotion();
  const travel = reduced ? 1 : easeOutCubic(Math.min(1, progress / 0.62));
  const ox = corner.ox * width * (1 - travel);
  const oy = corner.oy * height * (1 - travel);
  const tilt = reduced ? 0 : corner.tilt * (1 - travel * 0.62);
  ctx.save();
  ctx.translate(width / 2 + ox, height / 2 + oy);
  ctx.rotate(tilt);
  ctx.translate(-width / 2, -height / 2);
  paint();
  ctx.restore();
}

function drawSettled(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  roster: readonly string[],
  count: number,
): void {
  const slots = places(roster.length, width, height);
  for (let index = 0; index < count && index < roster.length; index += 1) {
    const place = slots[index];
    if (!place) continue;
    inkName(ctx, roster[index] ?? '', place.x, place.y, place.maxWidth, place.font, PARCHMENT_PALETTE.ink);
  }
}

function drawWaiting(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  roster: readonly string[],
  from: number,
): void {
  const slots = places(roster.length, width, height);
  ctx.save();
  ctx.globalAlpha = 0.28;
  for (let index = from; index < roster.length; index += 1) {
    const place = slots[index];
    if (!place) continue;
    inkName(ctx, roster[index] ?? '', place.x, place.y, place.maxWidth, place.font, PARCHMENT_PALETTE.ink);
  }
  ctx.restore();
}

function drawArrival(
  ctx: CanvasRenderingContext2D,
  name: string,
  place: NameSlot,
  progress: number,
  style: number,
): void {
  const eased = easeOutCubic(Math.min(1, progress));
  if (style === 0) drawFall(ctx, name, place, eased);
  else if (style === 1) drawWritten(ctx, name, place, eased);
  else drawBurned(ctx, name, place, eased);
}

function drawFall(ctx: CanvasRenderingContext2D, name: string, place: NameSlot, eased: number): void {
  ctx.save();
  ctx.translate(place.x, place.y + (1 - eased) * place.font * 4.2);
  ctx.rotate(-0.14 + eased * 0.07);
  ctx.globalAlpha = Math.min(1, eased * 1.4);
  inkName(ctx, name, 0, 0, place.maxWidth, place.font, PARCHMENT_PALETTE.ink);
  ctx.restore();
}

function drawWritten(ctx: CanvasRenderingContext2D, name: string, place: NameSlot, eased: number): void {
  const measured = Math.min(place.maxWidth, measureName(ctx, name, place.font) + place.font * 0.4);
  const width = measured * Math.max(0.04, eased);
  const left = place.x - measured / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, place.y - place.font, width, place.font * 2);
  ctx.clip();
  inkName(ctx, name, place.x, place.y, place.maxWidth, place.font, PARCHMENT_PALETTE.ink);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = PARCHMENT_PALETTE.gold;
  ctx.lineWidth = Math.max(1.5, place.font * 0.06);
  const nib = left + width;
  ctx.beginPath();
  ctx.moveTo(nib, place.y - place.font * 0.45);
  ctx.lineTo(nib, place.y + place.font * 0.45);
  ctx.stroke();
  ctx.restore();
}

function measureName(ctx: CanvasRenderingContext2D, name: string, fontSize: number): number {
  ctx.save();
  ctx.font = `700 ${fontSize}px "Cinzel", Georgia, serif`;
  const width = ctx.measureText(name).width;
  ctx.restore();
  return width;
}

function drawBurned(ctx: CanvasRenderingContext2D, name: string, place: NameSlot, eased: number): void {
  const measured = Math.min(place.maxWidth, measureName(ctx, name, place.font) + place.font * 0.35);
  const left = place.x - measured / 2;
  inkName(ctx, name, place.x, place.y, place.maxWidth, place.font, PARCHMENT_PALETTE.goldBright);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, place.y - place.font + place.font * 2 * (1 - eased), measured, place.font * 2 * eased);
  ctx.clip();
  inkName(ctx, name, place.x, place.y, place.maxWidth, place.font, PARCHMENT_PALETTE.ink);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 1 - eased;
  ctx.strokeStyle = PARCHMENT_PALETTE.crimson;
  ctx.lineWidth = Math.max(1.5, place.font * 0.05);
  const emberY = place.y - place.font + place.font * 2 * (1 - eased);
  ctx.beginPath();
  ctx.moveTo(left, emberY);
  ctx.lineTo(left + measured, emberY);
  ctx.stroke();
  ctx.restore();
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
