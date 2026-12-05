import type { OverlayState } from '@features/overlay/domain/overlay.interface';
import { timerLabel, timerRemaining } from '@features/overlay/domain/timer';
import { drawClock, drawCrispText, drawManuscriptPoint, drawShieldPath, parchmentNoise } from '@features/overlay/infrastructure/overlay-draw';

export function drawManuscriptHud(ctx: CanvasRenderingContext2D, state: OverlayState): void {
  const noise = parchmentNoise(ctx);
  const top = 36;
  const p1Edge = 866;
  const p2Edge = 1054;
  const ink = '#3c2411';

  const fillParchment = (x: number, y: number, height: number): void => {
    const gradient = ctx.createLinearGradient(0, y, 0, y + height);
    gradient.addColorStop(0, '#f3e4c3');
    gradient.addColorStop(0.58, '#e1c695');
    gradient.addColorStop(1, '#cda970');
    ctx.fillStyle = gradient;
    ctx.fill();
    if (noise) {
      ctx.fillStyle = noise;
      ctx.fill();
    }
  };

  const wing = (isP1: boolean): void => {
    const name = (isP1 ? state.p1Name : state.p2Name) || (isP1 ? 'PLAYER 1' : 'PLAYER 2');
    const points = isP1 ? state.p1Points : state.p2Points;
    const accent = isP1 ? state.p1Color : state.p2Color;
    const tag = isP1 ? 'P1' : 'P2';
    let y = top + 22;
    ctx.font = '900 31px "Cinzel", Georgia, serif';
    const plateW = Math.min(680, Math.max(440, ctx.measureText(name.toUpperCase()).width + 140));
    const plateH = 62;
    const plateX = isP1 ? p1Edge - plateW : p2Edge;
    ctx.save();
    ctx.shadowColor = 'rgba(18, 10, 4, 0.58)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 7;
    ctx.beginPath();
    ctx.roundRect(plateX, y, plateW, plateH, 4);
    fillParchment(plateX, y, plateH);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 4;
    ctx.strokeStyle = accent;
    ctx.stroke();

    const tagW = 42;
    const tagH = 27;
    const tagX = isP1 ? plateX + 26 : plateX + plateW - 26 - tagW;
    const tagY = y + (plateH - tagH) / 2;
    ctx.fillStyle = accent;
    ctx.fillRect(tagX, tagY, tagW, tagH);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ink;
    ctx.strokeRect(tagX, tagY, tagW, tagH);
    ctx.font = 'italic 16px "IM Fell English", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCrispText(ctx, tag, tagX + tagW / 2, tagY + tagH / 2 + 1, '#fff8e7');
    ctx.font = '900 31px "Cinzel", Georgia, serif';
    ctx.textAlign = isP1 ? 'right' : 'left';
    const textX = isP1 ? plateX + plateW - 28 : plateX + 28;
    drawCrispText(ctx, name.toUpperCase(), textX, y + plateH / 2 + 1, '#261408', plateW - 112);
    ctx.restore();
    y += plateH + 36;
    const target = state.pointsToWin || 5;
    const gap = Math.min(72, 420 / target);
    for (let point = 1; point <= target; point++) {
      const circleX = isP1 ? p1Edge - 36 - (point - 1) * gap : p2Edge + 36 + (point - 1) * gap;
      drawManuscriptPoint(ctx, circleX, y, point <= points);
    }
  };

  wing(true);
  wing(false);

  const cx = 960;
  const shieldW = 152;
  const shieldH = 132;
  ctx.save();
  ctx.shadowColor = 'rgba(18, 10, 4, 0.65)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  drawShieldPath(ctx, cx, top, shieldW, shieldH);
  fillParchment(cx - shieldW / 2, top, shieldH);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 4;
  ctx.strokeStyle = ink;
  ctx.stroke();
  drawShieldPath(ctx, cx, top + 6, shieldW - 12, shieldH - 12);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#8a6427';
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = 'rgba(60, 36, 17, 0.24)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 42, top + 22);
  ctx.lineTo(cx + 42, top + 96);
  ctx.moveTo(cx - 34, top + 74);
  ctx.lineTo(cx - 18, top + 58);
  ctx.moveTo(cx + 42, top + 22);
  ctx.lineTo(cx - 42, top + 96);
  ctx.moveTo(cx + 18, top + 58);
  ctx.lineTo(cx + 34, top + 74);
  ctx.stroke();
  ctx.restore();
  ctx.font = '900 48px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawCrispText(ctx, (state.centerMain || 'VS').toUpperCase(), cx, top + 56, '#2b180a', 115);

  const round = (state.roundText || 'ASSAULT I').toUpperCase();
  ctx.font = '900 16px "Cinzel", Georgia, serif';
  const ribbonW = Math.max(190, ctx.measureText(round).width + 62);
  const ribbonH = 34;
  const ribbonY = top + shieldH + 8;
  ctx.shadowColor = 'rgba(20, 10, 4, 0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.beginPath();
  ctx.roundRect(cx - ribbonW / 2, ribbonY, ribbonW, ribbonH, 4);
  fillParchment(cx - ribbonW / 2, ribbonY, ribbonH);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = ink;
  ctx.stroke();
  drawCrispText(ctx, round, cx, ribbonY + ribbonH / 2 + 1, '#2a1709', ribbonW - 32);
  ctx.restore();
  drawClock(ctx, timerLabel(timerRemaining(state, Date.now())), cx, ribbonY + ribbonH + 28, ink, '#f3e4c3');
}
