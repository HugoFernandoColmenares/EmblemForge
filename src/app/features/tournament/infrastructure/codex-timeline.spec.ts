import { describe, expect, it } from 'vitest';
import { buildTimeline, clampBeat, presentationRoster } from '@features/tournament/infrastructure/codex-timeline';
import type { Tournament } from '@features/tournament/domain/tournament.interface';

const cup: Tournament = {
  titulo: 'Copa',
  formato: 'eliminacion',
  rondas: [
    {
      nombre: 'Final',
      combates: [{ id: 'F', izquierda: 'Ana', derecha: 'Luis', ganador: 'Ana' }],
    },
  ],
};

describe('presentación del códice', () => {
  it('lista cada nombre una vez y deja fuera el paso franco', () => {
    const roster = presentationRoster({
      titulo: 'Copa',
      rondas: [
        {
          nombre: 'Grupo A',
          combates: [
            { izquierda: 'Ana', derecha: 'Luis' },
            { izquierda: 'Luis', derecha: 'Paso Franco (BYE)' },
            { izquierda: '1º A', derecha: 'Por decidir' },
          ],
        },
      ],
    });
    expect(roster).toEqual(['Ana', 'Luis']);
  });

  it('da 5 s a cada nombre, al título, al enfrentamiento y al vencedor', () => {
    const timeline = buildTimeline(cup, 5);
    const span = (type: string): number => {
      const segment = timeline.segments.find((item) => item.type === type);
      return (segment?.end ?? 0) - (segment?.start ?? 0);
    };
    expect(timeline.segments.filter((item) => item.type === 'roll')).toHaveLength(2);
    expect(span('roll')).toBe(5);
    expect(span('title')).toBe(5);
    expect(span('clash')).toBe(5);
    expect(span('winner')).toBe(5);
    expect(timeline.segments.map((item) => item.type).slice(0, 3)).toEqual(['roll', 'roll', 'title']);
    expect(timeline.segments[3]?.type).toBe('intro');
  });

  it('recorta la pausa entre 1 y 12 segundos', () => {
    expect(clampBeat(0)).toBe(1);
    expect(clampBeat(5.2)).toBe(5);
    expect(clampBeat(30)).toBe(12);
  });
});
