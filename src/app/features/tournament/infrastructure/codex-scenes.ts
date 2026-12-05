import { PARCHMENT_PALETTE } from '@features/tournament/domain/tournament.data';
import type { CodexSegment, CodexTimeline } from '@features/tournament/domain/codex.interface';
import type { Tournament, TournamentMatch } from '@features/tournament/domain/tournament.interface';
import { easeInCubic, easeInOutQuad, easeOutCubic } from '@shared/util/easing';
import { drawTournamentBracket } from '@features/tournament/infrastructure/parchment-bracket';
import {
  drawClashSparks,
  drawFencingDiagram,
  drawLongsword,
  drawNameBanner,
  drawParchmentBase,
  drawTreatiseBorder,
} from '@features/tournament/infrastructure/parchment-primitives';
import { drawRollCall, drawTitleCard } from '@features/tournament/infrastructure/codex-presentation';
import { presentationRoster } from '@features/tournament/infrastructure/codex-timeline';
import { resolveMatchWinnerSide, toRoman } from '@features/tournament/infrastructure/tournament.engine';

export function renderFrameAtTime(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tournament: Tournament,
  timeline: CodexTimeline,
  timeSec: number,
): string {
  const clamped = Math.max(0, Math.min(timeline.totalDuration, timeSec));
  const segment =
    timeline.segments.find((item) => clamped >= item.start && clamped <= item.end) ??
    timeline.segments[timeline.segments.length - 1];
  if (!segment) return '';
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#140e0a';
  ctx.fillRect(0, 0, width, height);
  const span = segment.end - segment.start || 1;
  const progress = Math.max(0, Math.min(1, (clamped - segment.start) / span));

  if (segment.type === 'roll' && segment.nameIndex !== undefined) {
    drawRollCall(ctx, width, height, presentationRoster(tournament), segment.nameIndex, progress);
    return segment.label;
  }
  if (segment.type === 'title') {
    drawTitleCard(ctx, width, height, presentationRoster(tournament), tournament.titulo, progress);
    return segment.label;
  }
  if (segment.type === 'intro') {
    drawTournamentBracket(ctx, width, height, tournament, { revealedUpToRound: 1, completedRound: -1, completedMatch: -1 });
    return segment.label;
  }
  if (segment.type === 'clash' && segment.match && segment.roundName !== undefined && segment.roundIdx !== undefined) {
    drawClash(ctx, width, height, segment.match, segment.roundName, segment.roundIdx, progress);
    return segment.label;
  }
  if (segment.type === 'winner' && segment.match && segment.roundName) {
    drawWinner(ctx, width, height, segment.match, segment.roundName, Boolean(segment.exhibition), progress);
    return segment.label;
  }
  if (segment.type === 'advance' && segment.roundIdx !== undefined && segment.matchIdx !== undefined) {
    const round = tournament.rondas[segment.roundIdx];
    const lastInRound = segment.matchIdx === (round?.combates.length ?? 1) - 1 && progress > 0.75;
    drawTournamentBracket(ctx, width, height, tournament, {
      roundIdx: segment.roundIdx,
      matchIdx: segment.matchIdx,
      advanceProgress: easeInOutQuad(progress),
      revealedUpToRound: Math.max(1, lastInRound ? segment.roundIdx + 2 : segment.roundIdx + 1),
      completedRound: segment.roundIdx,
      completedMatch: segment.matchIdx,
    });
    return segment.label;
  }
  drawFinale(ctx, width, height, tournament, segment.champion ?? 'Campeón', progress);
  return segment.label;
}

function drawClash(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  match: TournamentMatch,
  roundName: string,
  roundIdx: number,
  progress: number,
): void {
  let shakeX = 0;
  let shakeY = 0;
  if (progress >= 0.42 && progress <= 0.58) {
    const intensity = (1 - Math.abs(progress - 0.5) / 0.08) * (width * 0.012);
    shakeX = Math.sin(progress * 180) * intensity;
    shakeY = Math.cos(progress * 210) * intensity * 0.7;
  }
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawParchmentBase(ctx, width, height);
  ctx.fillStyle = 'rgba(148, 37, 28, 0.11)';
  ctx.fillRect(width / 2, 0, width / 2, height);
  ctx.fillStyle = 'rgba(45, 71, 84, 0.08)';
  ctx.fillRect(0, 0, width / 2, height);
  drawFencingDiagram(ctx, width * 0.25, height * 0.54, height * 0.26, 0.12);
  drawFencingDiagram(ctx, width * 0.75, height * 0.54, height * 0.26, 0.12);

  const split = easeOutCubic(Math.min(1, progress / 0.16));
  ctx.save();
  ctx.strokeStyle = PARCHMENT_PALETTE.ink;
  ctx.lineWidth = Math.max(3, width * 0.004);
  ctx.beginPath();
  ctx.moveTo(width / 2, height * 0.5 - height * 0.44 * split);
  ctx.lineTo(width / 2, height * 0.5 + height * 0.44 * split);
  ctx.stroke();
  ctx.strokeStyle = PARCHMENT_PALETTE.gold;
  ctx.lineWidth = Math.max(1.5, width * 0.0018);
  ctx.beginPath();
  ctx.moveTo(width / 2 + 4, height * 0.5 - height * 0.42 * split);
  ctx.lineTo(width / 2 + 4, height * 0.5 + height * 0.42 * split);
  ctx.stroke();
  ctx.restore();

  drawNameBanner(ctx, `${toRoman(roundIdx + 1)}. ${roundName.toUpperCase()}`, width / 2, height * 0.11, width * 0.42, height * 0.08, {
    bg: PARCHMENT_PALETTE.vellumLight,
    border: PARCHMENT_PALETTE.ink,
    accent: PARCHMENT_PALETTE.gold,
    textColor: PARCHMENT_PALETTE.crimson,
  });

  const bannerW = width * 0.34;
  const bannerH = height * 0.16;
  const edgeOffset = bannerW * 0.52;
  const clashGap = bannerW * 0.48;
  let leftX: number;
  let rightX: number;
  let alpha = 1;
  if (progress < 0.15) {
    const k = easeOutCubic(progress / 0.15);
    leftX = -edgeOffset + k * (width * 0.24 + edgeOffset);
    rightX = width + edgeOffset - k * (width * 0.24 + edgeOffset);
  } else if (progress < 0.44) {
    const k = easeInCubic((progress - 0.15) / 0.29);
    leftX = width * 0.24 + k * (width / 2 - clashGap - width * 0.24);
    rightX = width * 0.76 - k * (width * 0.76 - (width / 2 + clashGap));
  } else if (progress < 0.55) {
    const k = Math.sin(((progress - 0.44) / 0.11) * Math.PI);
    leftX = width / 2 - clashGap - k * (width * 0.015);
    rightX = width / 2 + clashGap + k * (width * 0.015);
  } else {
    const k = easeInOutQuad((progress - 0.55) / 0.45);
    leftX = width / 2 - clashGap - k * (width / 2 - clashGap + edgeOffset);
    rightX = width / 2 + clashGap + k * (width / 2 - clashGap + edgeOffset);
    alpha = Math.max(0, 1 - Math.max(0, (progress - 0.82) / 0.18));
  }

  const swordOffset = width * 0.06;
  drawLongsword(ctx, leftX - swordOffset, height * 0.67, width * 0.19, -0.22, alpha);
  drawLongsword(ctx, rightX + swordOffset, height * 0.67, width * 0.19, Math.PI + 0.22, alpha);
  drawNameBanner(ctx, match.izquierda, leftX, height * 0.48, bannerW, bannerH, {
    bg: '#f7ebd2',
    border: PARCHMENT_PALETTE.ink,
    accent: PARCHMENT_PALETTE.prussian,
    textColor: PARCHMENT_PALETTE.ink,
    alpha,
  });
  drawNameBanner(ctx, match.derecha, rightX, height * 0.48, bannerW, bannerH, {
    bg: '#f5e1cf',
    border: PARCHMENT_PALETTE.ink,
    accent: PARCHMENT_PALETTE.crimson,
    textColor: PARCHMENT_PALETTE.ink,
    alpha,
  });
  if (progress >= 0.43 && progress <= 0.66) {
    const impact = (progress - 0.43) / 0.23;
    drawClashSparks(ctx, width / 2, height * 0.48, width * 0.14 * (0.5 + impact), Math.sin(impact * Math.PI));
  }
  drawTreatiseBorder(ctx, width, height, 'Lance de Armas — Encontro y Retirada');
  ctx.restore();
}

function drawWinner(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  match: TournamentMatch,
  roundName: string,
  exhibition: boolean,
  progress: number,
): void {
  const side = resolveMatchWinnerSide(match) ?? 'izquierda';
  const winnerName = side === 'izquierda' ? match.izquierda : match.derecha;
  const loserName = side === 'izquierda' ? match.derecha : match.izquierda;
  drawParchmentBase(ctx, width, height);
  drawFencingDiagram(ctx, width / 2, height * 0.52, height * 0.34, 0.15);
  const entry = easeOutCubic(Math.min(1, progress / 0.35));
  const exitAlpha = progress > 0.85 ? 1 - (progress - 0.85) / 0.15 : 1;

  ctx.save();
  ctx.globalAlpha = 0.45 * exitAlpha;
  ctx.fillStyle = PARCHMENT_PALETTE.ink;
  ctx.font = `italic ${Math.round(height * 0.04)}px "EB Garamond", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(`Vencido en liza: ${loserName}`, width / 2, height * 0.77);
  ctx.restore();

  drawLongsword(ctx, width / 2 - width * 0.1, height * 0.58, width * 0.26, -0.55, 0.85 * entry * exitAlpha);
  drawLongsword(ctx, width / 2 + width * 0.1, height * 0.58, width * 0.26, Math.PI + 0.55, 0.85 * entry * exitAlpha);
  ctx.save();
  ctx.globalAlpha = entry * exitAlpha;
  ctx.fillStyle = PARCHMENT_PALETTE.crimson;
  ctx.font = `700 ${Math.round(height * 0.055)}px "Cinzel", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('VENCEDOR DEL LANCE', width / 2, height * 0.21);
  ctx.fillStyle = PARCHMENT_PALETTE.ink;
  ctx.font = `italic ${Math.round(height * 0.032)}px "EB Garamond", Georgia, serif`;
  ctx.fillText(exhibition ? `${roundName} — Victoria de Honor` : `${roundName} — Pasa a la siguiente ronda`, width / 2, height * 0.27);
  ctx.restore();
  drawNameBanner(ctx, winnerName, width / 2, height * 0.48, width * 0.56, height * 0.19, {
    bg: '#fff3cf',
    border: PARCHMENT_PALETTE.gold,
    accent: PARCHMENT_PALETTE.crimson,
    textColor: PARCHMENT_PALETTE.crimson,
    alpha: entry * exitAlpha,
    scale: 0.85 + 0.15 * entry,
  });
  drawTreatiseBorder(ctx, width, height, 'Proclamación de Victoria');
}

function drawFinale(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tournament: Tournament,
  champion: string,
  progress: number,
): void {
  drawParchmentBase(ctx, width, height);
  drawFencingDiagram(ctx, width / 2, height * 0.52, height * 0.38, 0.18);
  const reveal = easeOutCubic(Math.min(1, progress / 0.4));
  drawLongsword(ctx, width / 2 - width * 0.13, height * 0.62, width * 0.3, -0.58, reveal);
  drawLongsword(ctx, width / 2 + width * 0.13, height * 0.62, width * 0.3, Math.PI + 0.58, reveal);
  ctx.save();
  ctx.globalAlpha = reveal;
  ctx.fillStyle = PARCHMENT_PALETTE.ink;
  ctx.font = `700 ${Math.round(height * 0.042)}px "Cinzel", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(tournament.titulo.toUpperCase(), width / 2, height * 0.16);
  ctx.fillStyle = PARCHMENT_PALETTE.crimson;
  ctx.font = `700 ${Math.round(height * 0.068)}px "Cinzel", Georgia, serif`;
  ctx.fillText('MAESTRO CAMPEÓN', width / 2, height * 0.26);
  ctx.restore();
  drawNameBanner(ctx, champion, width / 2, height * 0.49, width * 0.64, height * 0.21, {
    bg: '#fff4d4',
    border: PARCHMENT_PALETTE.gold,
    accent: PARCHMENT_PALETTE.crimson,
    textColor: PARCHMENT_PALETTE.ink,
    alpha: reveal,
    scale: 0.8 + 0.2 * reveal,
  });
  ctx.save();
  ctx.globalAlpha = reveal;
  ctx.strokeStyle = PARCHMENT_PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(width / 2, height * 0.72, height * 0.055, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();
  drawTreatiseBorder(ctx, width, height, 'Finis Coronat Opus');
}

export type { CodexSegment };
