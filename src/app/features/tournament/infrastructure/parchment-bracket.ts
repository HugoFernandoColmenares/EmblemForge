import { PARCHMENT_PALETTE } from '@features/tournament/domain/tournament.data';
import type { BracketHighlight, BracketNode, BracketSlot, IndexedRound } from '@features/tournament/domain/parchment.interface';
import type { Tournament } from '@features/tournament/domain/tournament.interface';
import { resolveMatchWinnerName, resolveMatchWinnerSide, toRoman } from '@features/tournament/infrastructure/tournament.engine';
import {
  drawElbowLine,
  drawFencingDiagram,
  drawNameBanner,
  drawParchmentBase,
  drawTreatiseBorder,
} from '@features/tournament/infrastructure/parchment-primitives';

export function drawTournamentBracket(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tournament: Tournament,
  highlight: BracketHighlight = {},
): void {
  drawParchmentBase(ctx, width, height);
  drawFencingDiagram(ctx, width * 0.5, height * 0.54, height * 0.34, 0.1);
  drawTreatiseBorder(ctx, width, height, 'Codex Duelli — Tabla de Enfrentamientos');

  ctx.save();
  ctx.fillStyle = PARCHMENT_PALETTE.crimson;
  ctx.font = `700 ${Math.round(height * 0.055)}px "Cinzel", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tournament.titulo.toUpperCase(), width / 2, height * 0.095);
  ctx.strokeStyle = PARCHMENT_PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width * 0.24, height * 0.13);
  ctx.lineTo(width * 0.76, height * 0.13);
  ctx.stroke();
  ctx.restore();

  const mainRounds: IndexedRound[] = [];
  const exhibitionRounds: IndexedRound[] = [];
  tournament.rondas.forEach((round, index) => {
    (round.esExhibicion ? exhibitionRounds : mainRounds).push({ round, index });
  });
  if (mainRounds.length === 0) return;

  const totalCols = mainRounds.length + 1;
  const padX = width * 0.065;
  const colW = (width - padX * 2) / totalCols;
  const topY = height * 0.18;
  const usableH = exhibitionRounds.length > 0 ? height * 0.62 : height * 0.74;
  const centers: BracketSlot[][] = [];

  mainRounds.forEach(({ round, index }, column) => {
    const xCenter = padX + colW * (column + 0.5);
    ctx.save();
    ctx.fillStyle = PARCHMENT_PALETTE.ink;
    ctx.font = `700 ${Math.round(height * 0.025)}px "Cinzel", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`${toRoman(column + 1)}. ${round.nombre}`, xCenter, topY - height * 0.015);
    ctx.restore();

    const stepY = usableH / round.combates.length;
    centers[column] = [];
    round.combates.forEach((match, matchIndex) => {
      const cy = topY + stepY * (matchIndex + 0.5);
      const boxW = Math.min(colW * 0.84, width * 0.22);
      const boxH = Math.min(stepY * 0.72, height * 0.12);
      const focused = highlight.roundIdx === index && highlight.matchIdx === matchIndex;
      const slot: BracketSlot = { x: xCenter, y: cy, boxW, boxH, match, originalIdx: index };
      centers[column]?.push(slot);

      const reveal =
        highlight.showAll || column === 0 || index < (highlight.revealedUpToRound ?? tournament.rondas.length);
      paintMatchBox(
        ctx,
        slot,
        matchIndex,
        reveal ? match.izquierda : '— Por dilucidar —',
        reveal ? match.derecha : '— Por dilucidar —',
        focused,
        highlight,
      );
    });
  });

  const namedLinks = tournament.formato === 'doble' || tournament.formato === 'grupos';
  for (let column = 0; column < mainRounds.length - 1; column++) {
    const current = centers[column] ?? [];
    const next = centers[column + 1] ?? [];
    current.forEach((from, matchIndex) => connectMatch(ctx, from, next, matchIndex, highlight, namedLinks));
  }

  const last = mainRounds[mainRounds.length - 1];
  const finalCenter = centers[mainRounds.length - 1]?.[0];
  if (!last || !finalCenter) return;
  const champX = padX + colW * (mainRounds.length + 0.5);
  const champY = topY + usableH * 0.5;
  const champW = Math.min(colW * 0.88, width * 0.22);
  const champH = height * 0.13;
  const champResolved =
    Boolean(highlight.showAll) ||
    ((highlight.completedRound ?? -1) >= last.index && (highlight.completedMatch ?? -1) >= 0);
  const champAdvancing = highlight.roundIdx === last.index && highlight.matchIdx === 0 && typeof highlight.advanceProgress === 'number';
  const target: BracketNode = { x: champX, y: champY, boxW: champW, boxH: champH };
  drawElbowLine(ctx, finalCenter, target, 0, 'rgba(36, 24, 17, 0.28)', 1.4, 1);
  if (champResolved || champAdvancing) {
    drawElbowLine(ctx, finalCenter, target, 0, PARCHMENT_PALETTE.gold, 3, champAdvancing ? (highlight.advanceProgress ?? 1) : 1);
  }

  ctx.save();
  ctx.fillStyle = PARCHMENT_PALETTE.gold;
  ctx.font = `700 ${Math.round(height * 0.025)}px "Cinzel", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('CAMPEÓN', champX, topY - height * 0.015);
  ctx.restore();

  const finalMatch = last.round.combates[0];
  const champName = champResolved && finalMatch ? resolveMatchWinnerName(finalMatch) || 'Vencedor' : '— Corona de Laurel —';
  drawNameBanner(ctx, champName, champX, champY, champW, champH, {
    bg: champResolved ? '#fff3cf' : 'rgba(247, 236, 212, 0.65)',
    border: champResolved ? PARCHMENT_PALETTE.gold : PARCHMENT_PALETTE.ink,
    accent: PARCHMENT_PALETTE.crimson,
    textColor: champResolved ? PARCHMENT_PALETTE.crimson : PARCHMENT_PALETTE.inkFaded,
  });

  const exhibition = exhibitionRounds[0];
  const exhibitionMatch = exhibition?.round.combates[0];
  if (!exhibition || !exhibitionMatch) return;
  const exW = width * 0.34;
  const exH = height * 0.11;
  const exX = width - padX - exW / 2;
  const exY = height * 0.855;
  const focused = highlight.roundIdx === exhibition.index;
  const resolved =
    Boolean(highlight.showAll) ||
    (highlight.completedRound ?? -1) > exhibition.index ||
    (highlight.completedRound === exhibition.index && (highlight.completedMatch ?? -1) >= 0);
  ctx.save();
  ctx.fillStyle = PARCHMENT_PALETTE.gold;
  ctx.font = `700 ${Math.round(height * 0.022)}px "Cinzel", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('★ COMBATE DE EXHIBICIÓN ★', exX, exY - exH / 2 - height * 0.018);
  const label = resolved
    ? `${exhibitionMatch.izquierda} vs ${exhibitionMatch.derecha}  →  ${resolveMatchWinnerName(exhibitionMatch) ?? ''}`
    : `${exhibitionMatch.izquierda}  vs  ${exhibitionMatch.derecha}`;
  drawNameBanner(ctx, label, exX, exY, exW, exH, {
    bg: focused ? '#fff3cf' : 'rgba(247, 236, 212, 0.9)',
    border: focused ? PARCHMENT_PALETTE.crimson : PARCHMENT_PALETTE.gold,
    accent: PARCHMENT_PALETTE.ink,
    textColor: PARCHMENT_PALETTE.ink,
  });
  ctx.restore();
}

function paintMatchBox(
  ctx: CanvasRenderingContext2D,
  slot: BracketSlot,
  matchIndex: number,
  leftName: string,
  rightName: string,
  focused: boolean,
  highlight: BracketHighlight,
): void {
  ctx.save();
  if (focused) {
    ctx.shadowColor = PARCHMENT_PALETTE.goldBright;
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = focused ? '#fff5dc' : 'rgba(247, 236, 212, 0.86)';
  ctx.strokeStyle = focused ? PARCHMENT_PALETTE.crimson : PARCHMENT_PALETTE.ink;
  ctx.lineWidth = focused ? 2.5 : 1.5;
  ctx.fillRect(slot.x - slot.boxW / 2, slot.y - slot.boxH / 2, slot.boxW, slot.boxH);
  ctx.strokeRect(slot.x - slot.boxW / 2, slot.y - slot.boxH / 2, slot.boxW, slot.boxH);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(36, 24, 17, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(slot.x - slot.boxW / 2 + 4, slot.y);
  ctx.lineTo(slot.x + slot.boxW / 2 - 4, slot.y);
  ctx.stroke();

  const winner = resolveMatchWinnerSide(slot.match);
  const resolved =
    Boolean(highlight.showAll) ||
    slot.originalIdx < (highlight.completedRound ?? -1) ||
    (slot.originalIdx === highlight.completedRound && matchIndex <= (highlight.completedMatch ?? -1));
  const fontSize = Math.max(9, Math.round(slot.boxH * 0.28));
  drawFighter(ctx, slot, leftName, slot.y - slot.boxH * 0.24, fontSize, resolved && winner === 'izquierda', resolved && winner === 'derecha');
  drawFighter(ctx, slot, rightName, slot.y + slot.boxH * 0.24, fontSize, resolved && winner === 'derecha', resolved && winner === 'izquierda');
  ctx.restore();
}

function drawFighter(
  ctx: CanvasRenderingContext2D,
  slot: BracketSlot,
  label: string,
  y: number,
  fontSize: number,
  isWinner: boolean,
  isLoser: boolean,
): void {
  let size = fontSize;
  ctx.font = `${isWinner ? '700' : '500'} ${size}px "EB Garamond", Georgia, serif`;
  while (ctx.measureText(label).width > slot.boxW - 14 && size > 8) {
    size -= 1;
    ctx.font = `${isWinner ? '700' : '500'} ${size}px "EB Garamond", Georgia, serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isWinner ? PARCHMENT_PALETTE.crimson : isLoser ? PARCHMENT_PALETTE.inkFaded : PARCHMENT_PALETTE.ink;
  ctx.fillText(label, slot.x, y);
}

function connectMatch(
  ctx: CanvasRenderingContext2D,
  from: BracketSlot,
  next: readonly BracketSlot[],
  matchIndex: number,
  highlight: BracketHighlight,
  namedLinks: boolean,
): void {
  const winnerName = resolveMatchWinnerName(from.match);
  let target = winnerName ? next.find((candidate) => candidate.match.izquierda === winnerName || candidate.match.derecha === winnerName) : undefined;
  let offset: number;
  if (target && winnerName) {
    offset = target.match.izquierda === winnerName ? -0.22 : 0.22;
  } else if (namedLinks) {
    return;
  } else {
    target = next[Math.floor(matchIndex / 2)];
    offset = matchIndex % 2 === 0 ? -0.22 : 0.22;
  }
  if (!target) return;

  const advancing = highlight.roundIdx === from.originalIdx && highlight.matchIdx === matchIndex && typeof highlight.advanceProgress === 'number';
  const completed =
    Boolean(highlight.showAll) ||
    from.originalIdx < (highlight.completedRound ?? -1) ||
    (from.originalIdx === highlight.completedRound && matchIndex <= (highlight.completedMatch ?? -1));
  drawElbowLine(ctx, from, target, offset, 'rgba(36, 24, 17, 0.28)', 1.4, 1);
  if (completed || advancing) {
    drawElbowLine(ctx, from, target, offset, PARCHMENT_PALETTE.crimson, 2.6, advancing ? (highlight.advanceProgress ?? 1) : 1);
  }
}
