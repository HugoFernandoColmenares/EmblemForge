import type { OverlayState } from '@features/overlay/domain/overlay.interface';
import { timerLabel, timerRemaining } from '@features/overlay/domain/timer';
import { drawArcadePoint, drawClock, drawCrispText, drawHexagon, drawSkewedRect } from '@features/overlay/infrastructure/overlay-draw';

export function drawArcadeHud(ctx: CanvasRenderingContext2D, state: OverlayState): void {
  const showHealth = state.visualStyle !== 'manuscript' && state.showHealth;
  const top = 36;
  const wingOffset = showHealth ? 10 : 22;
  const wingWidth = 750;
  const p1Edge = 866;
  const p2Edge = 1054;

  const wing = (isP1: boolean): void => {
    const name = (isP1 ? state.p1Name : state.p2Name) || (isP1 ? 'PLAYER 1' : 'PLAYER 2');
    const points = isP1 ? state.p1Points : state.p2Points;
    const health = isP1 ? state.p1Health : state.p2Health;
    const accent = isP1 ? state.p1Color : state.p2Color;
    const tag = isP1 ? 'P1' : 'P2';
    let y = top + wingOffset;

    if (showHealth) {
      const x = isP1 ? p1Edge - wingWidth : p2Edge;
      const barH = 40;
      const skew = isP1 ? -9 : 9;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      drawSkewedRect(ctx, x, y, wingWidth, barH, skew);
      const background = ctx.createLinearGradient(0, y, 0, y + barH);
      background.addColorStop(0, '#0b0d14');
      background.addColorStop(1, '#1d2233');
      ctx.fillStyle = background;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#d7deed';
      ctx.stroke();
      if (health > 0) {
        const pad = 5;
        const maxW = wingWidth - pad * 2;
        const fillW = maxW * (health / 100);
        const fillX = isP1 ? x + pad + (maxW - fillW) : x + pad;
        const fillSkew = isP1 ? -7 : 7;
        const barHeight = barH - pad * 2;
        drawSkewedRect(ctx, fillX, y + pad, fillW, barHeight, fillSkew);
        const fill = ctx.createLinearGradient(0, y, 0, y + barH);
        fill.addColorStop(0, '#fff59d');
        fill.addColorStop(0.35, state.barStart);
        fill.addColorStop(1, state.barEnd);
        ctx.fillStyle = fill;
        ctx.fill();
        drawSkewedRect(ctx, fillX + (isP1 ? -2 : 2), y + pad, fillW, barHeight * 0.42, fillSkew * 0.42);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fill();
      }
      ctx.beginPath();
      if (isP1) {
        ctx.moveTo(x + wingWidth + skew, y);
        ctx.lineTo(x + wingWidth - skew, y + barH);
      } else {
        ctx.moveTo(x + skew, y);
        ctx.lineTo(x - skew, y + barH);
      }
      ctx.lineWidth = 6;
      ctx.strokeStyle = accent;
      ctx.stroke();
      ctx.restore();
      y += barH + 10;
    }

    ctx.font = '33px "Russo One", Impact, sans-serif';
    const plateW = Math.min(680, Math.max(440, ctx.measureText(name.toUpperCase()).width + 135));
    const plateH = 58;
    const plateX = isP1 ? p1Edge - plateW : p2Edge;
    const plateSkew = isP1 ? -10 : 10;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;
    drawSkewedRect(ctx, plateX, y, plateW, plateH, plateSkew);
    const plate = ctx.createLinearGradient(0, y, 0, y + plateH);
    plate.addColorStop(0, '#252c40');
    plate.addColorStop(0.6, '#10141f');
    plate.addColorStop(1, '#181e2d');
    ctx.fillStyle = plate;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#7f8ba8';
    ctx.stroke();
    ctx.beginPath();
    if (isP1) {
      ctx.moveTo(plateX + plateW + plateSkew, y);
      ctx.lineTo(plateX + plateW - plateSkew, y + plateH);
    } else {
      ctx.moveTo(plateX + plateSkew, y);
      ctx.lineTo(plateX - plateSkew, y + plateH);
    }
    ctx.lineWidth = 8;
    ctx.strokeStyle = accent;
    ctx.stroke();

    const tagW = 42;
    const tagH = 26;
    const tagX = isP1 ? plateX + 26 : plateX + plateW - 26 - tagW;
    const tagY = y + (plateH - tagH) / 2;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(tagX, tagY, tagW, tagH, 3);
    ctx.fill();
    ctx.font = '16px "Russo One", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCrispText(ctx, tag, tagX + tagW / 2, tagY + tagH / 2 + 1, '#ffffff', undefined, 'rgba(0,0,0,0.9)', 2);
    ctx.font = '33px "Russo One", Impact, sans-serif';
    ctx.textAlign = isP1 ? 'right' : 'left';
    const textX = isP1 ? plateX + plateW - 28 : plateX + 28;
    drawCrispText(ctx, name.toUpperCase(), textX, y + plateH / 2 + 1, '#ffffff', plateW - 108, '#000000', 3);
    ctx.restore();

    y += plateH + 34;
    const target = state.pointsToWin || 5;
    const gap = Math.min(68, 420 / target);
    for (let point = 1; point <= target; point++) {
      const circleX = isP1 ? p1Edge - 36 - (point - 1) * gap : p2Edge + 36 + (point - 1) * gap;
      drawArcadePoint(ctx, circleX, y, point <= points);
    }
  };

  wing(true);
  wing(false);

  const cx = 960;
  const hexY = top + 56;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 6;
  drawHexagon(ctx, cx, hexY, 148, 112);
  const hex = ctx.createLinearGradient(0, hexY - 56, 0, hexY + 56);
  hex.addColorStop(0, '#2b3247');
  hex.addColorStop(0.55, '#10131d');
  hex.addColorStop(1, '#1e2436');
  ctx.fillStyle = hex;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 4;
  ctx.strokeStyle = state.goldColor;
  ctx.stroke();
  ctx.font = 'italic 52px "Russo One", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const vs = ctx.createLinearGradient(0, hexY - 24, 0, hexY + 24);
  vs.addColorStop(0.15, '#ffffff');
  vs.addColorStop(0.65, state.goldColor);
  vs.addColorStop(1, '#ff7b00');
  drawCrispText(ctx, (state.centerMain || 'VS').toUpperCase(), cx, hexY + 1, vs, 115, 'rgba(0,0,0,0.85)', 3);

  const round = (state.roundText || 'ROUND 1').toUpperCase();
  ctx.font = '18px "Russo One", Impact, sans-serif';
  const ribbonW = Math.max(164, ctx.measureText(round).width + 44);
  const ribbonH = 34;
  const ribbonY = top + 118;
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  drawSkewedRect(ctx, cx - ribbonW / 2, ribbonY, ribbonW, ribbonH, 4);
  const ribbon = ctx.createLinearGradient(0, ribbonY, 0, ribbonY + ribbonH);
  ribbon.addColorStop(0, '#1a1f2e');
  ribbon.addColorStop(1, '#0d1018');
  ctx.fillStyle = ribbon;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = state.goldColor;
  ctx.stroke();
  drawCrispText(ctx, round, cx, ribbonY + ribbonH / 2 + 1, '#ffffff', ribbonW - 20, '#000000', 2);
  ctx.restore();
  drawClock(ctx, timerLabel(timerRemaining(state, Date.now())), cx, ribbonY + ribbonH + 28, '#f3e4c3', '#16120e');
}
