import type { CodexSegment, CodexTimeline } from '@features/tournament/domain/codex.interface';
import type { Tournament } from '@features/tournament/domain/tournament.interface';
import { BYE_LABEL, PENDING_LABEL } from '@features/tournament/domain/tournament.data';
import { resolveMatchWinnerName } from '@features/tournament/infrastructure/tournament.engine';

const INTRO = 1.6;
const ADVANCE = 1.4;
const FINALE = 2.4;
export const DEFAULT_BEAT = 5;

const SKIPPED_NAMES = new Set([BYE_LABEL, PENDING_LABEL, '—']);

export function clampBeat(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BEAT;
  return Math.min(12, Math.max(1, Math.round(value * 2) / 2));
}

export function presentationRoster(tournament: Tournament): readonly string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const round of tournament.rondas) {
    for (const match of round.combates) {
      for (const raw of [match.izquierda, match.derecha]) {
        const name = raw.trim();
        if (!name || SKIPPED_NAMES.has(name) || /^\d+º/.test(name)) continue;
        if (seen.has(name)) continue;
        seen.add(name);
        names.push(name);
      }
    }
  }
  return names;
}

export function buildTimeline(tournament: Tournament, beat = DEFAULT_BEAT): CodexTimeline {
  const pause = clampBeat(beat);
  const segments: CodexSegment[] = [];
  let cursor = 0;
  const push = (segment: Omit<CodexSegment, 'start' | 'end'>, duration: number): void => {
    segments.push({ ...segment, start: cursor, end: cursor + duration });
    cursor += duration;
  };

  const roster = presentationRoster(tournament);
  roster.forEach((name, nameIndex) => {
    push({ type: 'roll', label: `Presentación: ${name}`, nameIndex }, pause);
  });
  if (roster.length > 0) {
    push({ type: 'title', label: tournament.titulo || 'Título del pergamino' }, pause);
  }
  push({ type: 'intro', label: 'Sorteo' }, INTRO);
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
        pause,
      );
      push(
        {
          type: 'winner',
          label: `Vencedor: ${resolveMatchWinnerName(match) || match.izquierda}`,
          ...shared,
        },
        pause,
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
