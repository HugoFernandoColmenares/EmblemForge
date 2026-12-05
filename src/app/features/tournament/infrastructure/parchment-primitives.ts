import { PARCHMENT_PALETTE } from '@features/tournament/domain/tournament.data';
import type { BracketNode, NameBannerOptions } from '@features/tournament/domain/parchment.interface';

const textureCache = new Map<string, HTMLCanvasElement>();

function contextOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D no disponible.');
  return context;
}

function parchmentTexture(width: number, height: number): HTMLCanvasElement {
  const key = `${width}x${height}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = contextOf(canvas);
  const base = ctx.createRadialGradient(width * 0.5, height * 0.45, width * 0.08, width * 0.5, height * 0.5, width * 0.72);
  base.addColorStop(0, PARCHMENT_PALETTE.vellumLight);
  base.addColorStop(0.65, PARCHMENT_PALETTE.vellumMid);
  base.addColorStop(1, '#b6945d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  let seed = 1337;
  const rand = (): number => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let index = 0; index < 65; index++) {
    const x = rand() * width;
    const y = rand() * height;
    const radius = (0.04 + rand() * 0.14) * width;
    const stain = ctx.createRadialGradient(x, y, 0, x, y, radius);
    stain.addColorStop(0, `rgba(128, 88, 42, ${0.03 + rand() * 0.04})`);
    stain.addColorStop(1, 'rgba(128, 88, 42, 0)');
    ctx.fillStyle = stain;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let index = 0; index < 450; index++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(56, 36, 18, 0.08)' : 'rgba(255, 248, 232, 0.14)';
    ctx.fillRect(rand() * width, rand() * height, 1.5, 1.5);
  }

  const edge = ctx.createRadialGradient(width / 2, height / 2, width * 0.36, width / 2, height / 2, width * 0.65);
  edge.addColorStop(0, 'rgba(36, 24, 17, 0)');
  edge.addColorStop(1, 'rgba(48, 30, 16, 0.42)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, width, height);
  textureCache.set(key, canvas);
  return canvas;
}

export function drawParchmentBase(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.drawImage(parchmentTexture(width, height), 0, 0);
}

export function drawTreatiseBorder(ctx: CanvasRenderingContext2D, width: number, height: number, subtitle = ''): void {
  const margin = Math.round(width * 0.025);
  ctx.save();
  ctx.strokeStyle = PARCHMENT_PALETTE.ink;
  ctx.lineWidth = Math.max(2, width * 0.003);
  ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);
  const inner = margin + Math.round(width * 0.008);
  ctx.strokeStyle = PARCHMENT_PALETTE.crimson;
  ctx.lineWidth = Math.max(1, width * 0.0016);
  ctx.strokeRect(inner, inner, width - inner * 2, height - inner * 2);

  const corners: readonly (readonly [number, number])[] = [
    [inner, inner],
    [width - inner, inner],
    [inner, height - inner],
    [width - inner, height - inner],
  ];
  const radius = width * 0.012;
  for (const [cx, cy] of corners) {
    ctx.fillStyle = PARCHMENT_PALETTE.vellumLight;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PARCHMENT_PALETTE.ink;
    ctx.lineWidth = Math.max(1.5, width * 0.002);
    ctx.stroke();
    ctx.fillStyle = PARCHMENT_PALETTE.gold;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  if (subtitle) {
    ctx.font = `italic ${Math.round(height * 0.028)}px "EB Garamond", Georgia, serif`;
    ctx.fillStyle = PARCHMENT_PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subtitle, width / 2, height - margin * 0.5);
  }
  ctx.restore();
}

export function drawFencingDiagram(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, alpha = 0.14): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = PARCHMENT_PALETTE.ink;
  ctx.lineWidth = Math.max(1.5, radius * 0.015);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  const square = radius * 0.707;
  ctx.strokeRect(cx - square, cy - square, square * 2, square * 2);
  ctx.beginPath();
  for (let spoke = 0; spoke < 8; spoke++) {
    const angle = (spoke * Math.PI) / 4;
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawLongsword(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  angle: number,
  alpha = 1,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  const bladeLen = length * 0.74;
  const bladeW = Math.max(3, length * 0.036);
  const guardW = length * 0.24;
  const gripLen = length * 0.18;

  ctx.fillStyle = '#e7dfd0';
  ctx.strokeStyle = PARCHMENT_PALETTE.ink;
  ctx.lineWidth = Math.max(1.2, length * 0.012);
  ctx.beginPath();
  ctx.moveTo(0, -bladeW / 2);
  ctx.lineTo(bladeLen * 0.88, -bladeW * 0.36);
  ctx.lineTo(bladeLen, 0);
  ctx.lineTo(bladeLen * 0.88, bladeW * 0.36);
  ctx.lineTo(0, bladeW / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(bladeLen * 0.9, 0);
  ctx.stroke();

  ctx.strokeStyle = PARCHMENT_PALETTE.gold;
  ctx.lineWidth = Math.max(3, length * 0.028);
  ctx.beginPath();
  ctx.moveTo(0, -guardW / 2);
  ctx.lineTo(0, guardW / 2);
  ctx.stroke();
  ctx.strokeStyle = PARCHMENT_PALETTE.ink;
  ctx.lineWidth = Math.max(1.2, length * 0.01);
  ctx.strokeRect(-bladeW * 0.3, -guardW / 2, bladeW * 0.6, guardW);
  ctx.fillStyle = PARCHMENT_PALETTE.crimson;
  ctx.fillRect(-gripLen, -bladeW * 0.35, gripLen, bladeW * 0.7);
  ctx.strokeRect(-gripLen, -bladeW * 0.35, gripLen, bladeW * 0.7);
  ctx.fillStyle = PARCHMENT_PALETTE.gold;
  ctx.beginPath();
  ctx.arc(-gripLen - bladeW * 0.55, 0, bladeW * 0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawNameBanner(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  maxWidth: number,
  height: number,
  options: NameBannerOptions = {},
): void {
  const bg = options.bg ?? PARCHMENT_PALETTE.vellumLight;
  const border = options.border ?? PARCHMENT_PALETTE.ink;
  const textColor = options.textColor ?? PARCHMENT_PALETTE.ink;
  const accent = options.accent ?? PARCHMENT_PALETTE.crimson;
  const alpha = options.alpha ?? 1;
  const scale = options.scale ?? 1;
  const fontWeight = options.fontWeight ?? '700';

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(36, 24, 17, 0.22)';
  ctx.fillRect(-maxWidth / 2 + 4, -height / 2 + 5, maxWidth, height);
  ctx.fillStyle = bg;
  ctx.fillRect(-maxWidth / 2, -height / 2, maxWidth, height);
  ctx.strokeStyle = border;
  ctx.lineWidth = Math.max(1.8, height * 0.05);
  ctx.strokeRect(-maxWidth / 2, -height / 2, maxWidth, height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(1, height * 0.025);
  ctx.strokeRect(-maxWidth / 2 + 4, -height / 2 + 4, maxWidth - 8, height - 8);

  let fontSize = Math.round(height * 0.44);
  ctx.font = `${fontWeight} ${fontSize}px "Cinzel", Georgia, serif`;
  while (ctx.measureText(text).width > maxWidth - 22 && fontSize > 11) {
    fontSize -= 1;
    ctx.font = `${fontWeight} ${fontSize}px "Cinzel", Georgia, serif`;
  }
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

export function drawElbowLine(
  ctx: CanvasRenderingContext2D,
  from: BracketNode,
  to: BracketNode,
  targetOffsetFactor: number,
  color: string,
  lineWidth: number,
  progress: number,
): void {
  const x1 = from.x + from.boxW / 2;
  const y1 = from.y;
  const x2 = to.x - to.boxW / 2;
  const y2 = to.y + to.boxH * targetOffsetFactor;
  const midX = (x1 + x2) / 2;
  const seg1 = Math.abs(midX - x1);
  const seg2 = Math.abs(y2 - y1);
  const seg3 = Math.abs(x2 - midX);
  const total = seg1 + seg2 + seg3 || 1;
  let remaining = total * Math.max(0, Math.min(1, progress));

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const first = Math.min(remaining, seg1);
  ctx.lineTo(x1 + first, y1);
  remaining -= first;
  if (remaining > 0) {
    const second = Math.min(remaining, seg2);
    const direction = y2 >= y1 ? 1 : -1;
    ctx.lineTo(midX, y1 + direction * second);
    remaining -= second;
  }
  if (remaining > 0) ctx.lineTo(midX + Math.min(remaining, seg3), y2);
  ctx.stroke();
  ctx.restore();
}

export function drawClashSparks(ctx: CanvasRenderingContext2D, cx: number, cy: number, maxRadius: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxRadius);
  glow.addColorStop(0, 'rgba(255, 248, 214, 0.95)');
  glow.addColorStop(0.4, 'rgba(232, 188, 98, 0.65)');
  glow.addColorStop(1, 'rgba(148, 37, 28, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, maxRadius, 0, Math.PI * 2);
  ctx.fill();
  for (let ray = 0; ray < 14; ray++) {
    const angle = (ray * Math.PI * 2) / 14 + 0.12;
    const inner = maxRadius * 0.22;
    const outer = maxRadius * (ray % 2 === 0 ? 1 : 0.68);
    ctx.strokeStyle = ray % 2 === 0 ? PARCHMENT_PALETTE.crimson : PARCHMENT_PALETTE.ink;
    ctx.lineWidth = ray % 2 === 0 ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.restore();
}
