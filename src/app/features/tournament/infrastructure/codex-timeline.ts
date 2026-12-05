import type { CodexSegment, CodexTimeline } from '@features/tournament/domain/codex.interface';
import type { Tournament } from '@features/tournament/domain/tournament.interface';
import { BYE_LABEL } from '@features/tournament/domain/tournament.data';
import { resolveMatchWinnerName } from '@features/tournament/infrastructure/tournament.engine';

const INTRO = 1.6;
const CLASH = 3.1;
const WINNER = 2;
const ADVANCE = 1.4;
const FINALE = 2.4;

export function buildTimeline(tournament: Tournament): CodexTimeline {
  const segments: CodexSegment[] = [];
  let cursor = 0;
  const push = (segment: Omit<CodexSegment, 'start' | 'end'>, duration: number): void => {
    segments.push({ ...segment, start: cursor, end: cursor + duration });
    cursor += duration;
  };

  push({ type: 'intro', label: 'Tabla Inicial' }, INTRO);
  tournament.rondas.forEach((round, roundIdx) => {
    round.combates.forEach((match, matchIdx) => {
      if (match.izquierda === BYE_LABEL || match.derecha === BYE_LABEL) return;
      const shared = {
        roundIdx,
        matchIdx,
        roundName: round.nombre,
        match,
        exhibition: Boolean(round.esExhibicion),
      };
      push(
        { type: 'clash', label: `${round.nombre}: ${match.izquierda} vs ${match.derecha}`, ...shared },
        CLASH,
      );
      push(
        {
          type: 'winner',
          label: `Vencedor: ${resolveMatchWinnerName(match) || match.izquierda}`,
          ...shared,
        },
        WINNER,
      );
      push({ type: 'advance', label: `Pase de Ronda (${round.nombre})`, ...shared }, ADVANCE);
    });
  });

  const official = tournament.rondas.filter((round) => !round.esExhibicion);
  const finalRound = official[official.length - 1] ?? tournament.rondas[tournament.rondas.length - 1];
  const finalMatch = finalRound?.combates[0];
  if (!finalRound || !finalMatch) throw new Error('El torneo no tiene una final.');
  const champion = resolveMatchWinnerName(finalMatch) || finalMatch.izquierda;
  push({ type: 'finale', label: `Campeón: ${champion}`, champion }, FINALE);
  return { segments, totalDuration: cursor };
}
