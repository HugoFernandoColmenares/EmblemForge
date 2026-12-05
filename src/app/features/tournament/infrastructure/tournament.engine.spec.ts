import { describe, expect, it } from 'vitest';
import { BYE_LABEL } from '@features/tournament/domain/tournament.data';
import {
  assignWinner,
  buildTournamentFromParticipants,
  toRoman,
  validateTournamentJson,
} from '@features/tournament/infrastructure/tournament.engine';

describe('tournament engine', () => {
  it('formats roman rounds', () => {
    expect(toRoman(1)).toBe('I');
    expect(toRoman(4)).toBe('IV');
    expect(toRoman(9)).toBe('IX');
  });

  it('builds a power-of-two bracket and awards a bye', () => {
    const tournament = buildTournamentFromParticipants(['Ada', 'Bea', 'Ciro'], 'Prueba');
    expect(tournament.titulo).toBe('Prueba');
    expect(tournament.rondas).toHaveLength(2);
    expect(tournament.rondas[0]?.combates).toHaveLength(2);
    const bye = tournament.rondas[0]?.combates.find(
      (match) => match.izquierda === BYE_LABEL || match.derecha === BYE_LABEL,
    );
    expect(bye).toBeTruthy();
    expect(bye?.ganador).toBe(bye?.izquierda === BYE_LABEL ? 'derecha' : 'izquierda');
  });

  it('rejects a short roster', () => {
    expect(() => buildTournamentFromParticipants(['Solo'])).toThrow(/2 participantes/);
  });

  it('moves the new winner into the next round', () => {
    const tournament = buildTournamentFromParticipants(['Ada', 'Bea', 'Ciro', 'Dina'], 'Prueba');
    const first = tournament.rondas[0]?.combates[0];
    expect(first).toBeTruthy();
    if (!first) return;
    const side = first.ganador === 'derecha' ? 'izquierda' : 'derecha';
    const next = assignWinner(tournament, 0, 0, side);
    const winner = side === 'izquierda' ? first.izquierda : first.derecha;
    const finalists = next.rondas[1]?.combates[0];
    expect(finalists?.izquierda === winner || finalists?.derecha === winner).toBe(true);
  });

  it('validates a codex json document', () => {
    const tournament = validateTournamentJson({
      titulo: 'Códice',
      rondas: [{ nombre: 'Final', combates: [{ izquierda: 'Ada', derecha: 'Bea', ganador: 'izquierda' }] }],
    });
    expect(tournament.titulo).toBe('Códice');
    expect(tournament.rondas[0]?.combates[0]?.izquierda).toBe('Ada');
  });

  it('rejects a document without rounds', () => {
    expect(() => validateTournamentJson({ titulo: 'Vacío' })).toThrow(/rondas/);
  });

  it('builds the same sample bracket for a fixed seed', () => {
    const first = buildTournamentFromParticipants(['Ada', 'Bea', 'Ciro', 'Dina'], 'Prueba', 20261203);
    const second = buildTournamentFromParticipants(['Ada', 'Bea', 'Ciro', 'Dina'], 'Prueba', 20261203);
    expect(first).toEqual(second);
  });
});
