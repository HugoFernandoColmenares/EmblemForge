import { describe, expect, it } from 'vitest';
import { buildSpecialCuadro, withSide } from './formats';
import { rosterFromTable } from './roster';

describe('roster paste', () => {
  it('keeps one name per line and reads a named CSV column', () => {
    expect(rosterFromTable('Ana\nLuis')).toBe('Ana\nLuis');
    expect(rosterFromTable('club,nombre\nA,Ana\nB,Luis')).toBe('Ana\nLuis');
    expect(rosterFromTable('Ana\tMadrid\nLuis\tSevilla')).toBe('Ana\nLuis');
  });
});

describe('group and double-elimination tableaux', () => {
  it('gives a group of four every pairing and then seats the leader in the final', () => {
    const names = ['Ana', 'Bo', 'Ciro', 'Dina'];
    let tableau = buildSpecialCuadro(names, 'Copa', 'grupos');
    const group = tableau.rondas[0];
    expect(group?.combates).toHaveLength(6);
    const pairs = new Set(group?.combates.map((match) => [match.izquierda, match.derecha].sort().join('|')));
    expect(pairs.size).toBe(6);
    expect(tableau.rondas.at(-1)?.combates[0]?.izquierda).toBe('1º A');

    for (const [roundIndex, round] of tableau.rondas.entries()) {
      if (!round.nombre.startsWith('Grupo')) continue;
      for (const [matchIndex, match] of round.combates.entries()) {
        tableau = withSide(tableau, roundIndex, matchIndex, match.izquierda === 'Ana' ? 'izquierda' : 'derecha');
      }
    }
    const final = tableau.rondas.at(-1)?.combates[0];
    expect(final?.izquierda === 'Ana' || final?.derecha === 'Ana').toBe(true);
  });

  it('sends winners up the main bracket and losers into the repechage', () => {
    let tableau = buildSpecialCuadro(['Ana', 'Bo', 'Ciro', 'Dina'], 'Copa', 'doble');
    const first = tableau.rondas[0]?.combates ?? [];
    expect(first).toHaveLength(2);
    tableau = withSide(tableau, 0, 0, 'izquierda');
    tableau = withSide(tableau, 0, 1, 'izquierda');
    const principalFinal = tableau.rondas.find((round) => round.nombre === 'Principal 2')?.combates[0];
    const losers = tableau.rondas.find((round) => round.nombre === 'Perdedores 1')?.combates[0];
    expect(principalFinal?.izquierda).toBe(first[0]?.izquierda);
    expect(principalFinal?.derecha).toBe(first[1]?.izquierda);
    expect(losers?.izquierda).toBe(first[0]?.derecha);
    expect(losers?.derecha).toBe(first[1]?.derecha);
  });
});
