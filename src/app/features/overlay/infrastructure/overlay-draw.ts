export function drawSkewedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  skew: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + skew, y);
  ctx.lineTo(x + width + skew, y);
  ctx.lineTo(x + width - skew, y + height);
  ctx.lineTo(x - skew, y + height);
  ctx.closePath();
}

export function drawHexagon(ctx: CanvasRenderingContext2D, cx: number, cy: number, width: number, height: number): void {
  const halfW = width / 2;
  const halfH = height / 2;
  const inset = width * 0.16;
  ctx.beginPath();
  ctx.moveTo(cx - halfW + inset, cy - halfH);
  ctx.lineTo(cx + halfW - inset, cy - halfH);
  ctx.lineTo(cx + halfW, cy);
  ctx.lineTo(cx + halfW - inset, cy + halfH);
  ctx.lineTo(cx - halfW + inset, cy + halfH);
  ctx.lineTo(cx - halfW, cy);
  ctx.closePath();
}

export function drawShieldPath(ctx: CanvasRenderingContext2D, cx: number, top: number, width: number, height: number): void {
  const half = width / 2;
  ctx.beginPath();
  ctx.moveTo(cx - half, top);
  ctx.lineTo(cx + half, top);
  ctx.lineTo(cx + half, top + height * 0.62);
  ctx.lineTo(cx, top + height);
  ctx.lineTo(cx - half, top + height * 0.62);
  ctx.closePath();
}

export function drawCrispText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string | CanvasGradient,
  maxWidth?: number,
  shadow?: string,
  shadowY = 2,
): void {
  ctx.save();
  if (shadow) {
    ctx.shadowColor = shadow;
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = shadowY;
  }
  ctx.fillStyle = fill;
  if (maxWidth === undefined) ctx.fillText(text, x, y);
  else ctx.fillText(text, x, y, maxWidth);
  ctx.restore();
}

export function drawArcadePoint(ctx: CanvasRenderingContext2D, cx: number, cy: number, active: boolean): void {
  ctx.save();
  const radius = 24;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  if (active) {
    ctx.shadowColor = '#ffd000';
    ctx.shadowBlur = 16;
    const gradient = ctx.createRadialGradient(cx - 6, cy - 6, 3, cx, cy, radius);
    gradient.addColorStop(0, 'rgba(255, 230, 0, 0.92)');
    gradient.addColorStop(1, 'rgba(255, 123, 0, 0.92)');
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff3b0';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#fff8c4';
    ctx.fill();
  } else {
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.stroke();
  }
  ctx.restore();
}

export function drawManuscriptPoint(ctx: CanvasRenderingContext2D, cx: number, cy: number, active: boolean): void {
  ctx.save();
  const radius = 25;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  if (active) {
    ctx.shadowColor = 'rgba(184, 134, 11, 0.7)';
    ctx.shadowBlur = 14;
    const gradient = ctx.createRadialGradient(cx - 6, cy - 6, 3, cx, cy, radius);
    gradient.addColorStop(0, 'rgba(226, 87, 71, 0.9)');
    gradient.addColorStop(0.65, 'rgba(155, 28, 28, 0.94)');
    gradient.addColorStop(1, 'rgba(94, 13, 13, 0.96)');
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#3c180c';
    ctx.stroke();
    const inner = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 14);
    inner.addColorStop(0, '#ffe699');
    inner.addColorStop(0.7, '#c88d22');
    inner.addColorStop(1, '#7d4e08');
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fillStyle = inner;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#4a150b';
    ctx.stroke();
  } else {
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(60, 36, 17, 0.72)';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(60, 36, 17, 0.35)';
    ctx.stroke();
  }
  ctx.restore();
}

let noiseCanvas: HTMLCanvasElement | null = null;

export function drawClock(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, ink: string, plate: string): void {
  ctx.save();
  ctx.font = '700 28px "EB Garamond", Georgia, serif';
  const width = Math.max(92, ctx.measureText(label).width + 28);
  ctx.fillStyle = plate;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, y - 18, width, 36, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 1);
  ctx.restore();
}

export function parchmentNoise(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (!noiseCanvas) {
    noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = 160;
    noiseCanvas.height = 160;
    const noise = noiseCanvas.getContext('2d');
    if (!noise) return null;
    let seed = 91;
    const rand = (): number => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let index = 0; index < 950; index++) {
      const alpha = rand() * 0.08;
      noise.fillStyle = rand() > 0.5 ? `rgba(85, 50, 18, ${alpha})` : `rgba(255, 248, 225, ${alpha})`;
      noise.fillRect(rand() * 160, rand() * 160, rand() * 2.5 + 0.5, rand() * 2 + 0.5);
    }
  }
  return ctx.createPattern(noiseCanvas, 'repeat');
}
