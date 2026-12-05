import { seedOrder } from '@features/tournament/domain/seeding';
import { BYE_LABEL, PENDING_LABEL } from '@features/tournament/domain/tournament.data';
import type { CuadroFormato, Tournament, TournamentMatch, TournamentRound, WinnerSide } from '@features/tournament/domain/tournament.interface';

const MAX_SPECIAL = 16;

interface Feed {
  readonly id: string;
  readonly outcome: 'winner' | 'loser';
}

interface PlanMatch {
  readonly id: string;
  readonly round: string;
  readonly left: string | Feed;
  readonly right: string | Feed;
}

export function buildSpecialCuadro(names: readonly string[], title: string, formato: Exclude<CuadroFormato, 'eliminacion'>): Tournament {
  const clean = names.map((name) => name.trim()).filter(Boolean);
  if (clean.length < 2) throw new Error('Se necesitan al menos 2 participantes para celebrar el torneo.');
  if (clean.length > MAX_SPECIAL) {
    throw new Error(formato === 'doble'
      ? 'La doble eliminación admite hasta 16 combatientes.'
      : 'Los grupos admiten hasta 16 combatientes.');
  }
  const titulo = (title.trim() || 'Codex Duelli').slice(0, 80);
  if (formato === 'doble') return settle({ titulo, formato, rondas: roundsFromPlan(doublePlan(clean)) });
  if (clean.length < 3) throw new Error('Un grupo necesita al menos 3 combatientes.');
  return settle({ titulo, formato, rondas: poolRounds(clean) });
}

export function settle(tournament: Tournament): Tournament {
  if (tournament.formato === 'doble') return settleDouble(tournament);
  if (tournament.formato === 'grupos') return settlePools(tournament);
  return tournament;
}

export function withSide(tournament: Tournament, roundIndex: number, matchIndex: number, side: WinnerSide): Tournament {
  const rondas = tournament.rondas.map((round, index) => {
    if (index !== roundIndex) return round;
    return {
      ...round,
      combates: round.combates.map((match, matchAt) => matchAt === matchIndex ? { ...match, ganador: side } : match),
    };
  });
  return settle({ ...tournament, rondas });
}

export function randomizeSpecial(tournament: Tournament, random: () => number = Math.random): Tournament {
  let current = tournament;
  for (let guard = 0; guard < 64; guard++) {
    const open = findOpen(current);
    if (!open) return current;
    current = withSide(current, open.round, open.match, random() < 0.5 ? 'izquierda' : 'derecha');
  }
  return current;
}

function findOpen(tournament: Tournament): { round: number; match: number } | null {
  for (let round = 0; round < tournament.rondas.length; round++) {
    const combates = tournament.rondas[round]?.combates ?? [];
    for (let match = 0; match < combates.length; match++) {
      const item = combates[match];
      if (!item || item.ganador) continue;
      if (!playable(item.izquierda) || !playable(item.derecha)) continue;
      return { round, match };
    }
  }
  return null;
}

function playable(name: string): boolean {
  return Boolean(name) && name !== BYE_LABEL && name !== PENDING_LABEL && !name.startsWith('1º ');
}

function settleDouble(tournament: Tournament): Tournament {
  const first = tournament.rondas[0];
  if (!first) return tournament;
  const slots = first.combates.flatMap((match) => [match.izquierda, match.derecha]);
  const previous = new Map(tournament.rondas.flatMap((round) => round.combates).filter((match) => match.id).map((match) => [match.id as string, match]));
  return { ...tournament, formato: 'doble', rondas: materialize(doublePlanFromSlots(slots), previous) };
}

function settlePools(tournament: Tournament): Tournament {
  const groups = tournament.rondas.filter((round) => round.nombre.startsWith('Grupo '));
  const previous = new Map(tournament.rondas.flatMap((round) => round.combates).filter((match) => match.id).map((match) => [match.id as string, match]));
  const plan = groups.length === 1 ? singleGroupFinal(groups[0] ?? { nombre: 'Grupo A', combates: [] }) : knockoutPlan(groups.map((round) => groupLeader(round)));
  return { ...tournament, formato: 'grupos', rondas: [...groups, ...materialize(plan, previous)] };
}

function singleGroupFinal(round: TournamentRound): PlanMatch[] {
  const ranked = groupRanking(round);
  return [{
    id: 'FINAL-1',
    round: 'Final de grupos',
    left: ranked[0] ?? '1º A',
    right: ranked[1] ?? '2º A',
  }];
}

function groupLeader(round: TournamentRound): string {
  return groupRanking(round)[0] ?? '1º A';
}

function groupRanking(round: TournamentRound): string[] {
  const mark = round.nombre.replace('Grupo ', '').trim() || 'A';
  const names = uniqueNames(round);
  if (names.length < 2 || round.combates.some((match) => !winnerName(match))) return [`1º ${mark}`, `2º ${mark}`];
  const wins = new Map(names.map((name) => [name, 0]));
  for (const match of round.combates) {
    const winner = winnerName(match);
    if (winner && wins.has(winner)) wins.set(winner, (wins.get(winner) ?? 0) + 1);
  }
  return [...names].sort((left, right) => (wins.get(right) ?? 0) - (wins.get(left) ?? 0) || left.localeCompare(right));
}

function uniqueNames(round: TournamentRound): string[] {
  const names: string[] = [];
  for (const match of round.combates) {
    for (const name of [match.izquierda, match.derecha]) {
      if (playable(name) && !names.includes(name)) names.push(name);
    }
  }
  return names;
}

function poolRounds(names: readonly string[]): TournamentRound[] {
  const groups = chunkGroups(names);
  const rounds = groups.map((group, index) => ({
    nombre: `Grupo ${letter(index)}`,
    combates: roundRobin(group).map((pair, matchIndex) => ({
      id: `G${letter(index)}-M${matchIndex + 1}`,
      izquierda: pair[0],
      derecha: pair[1],
    })),
  }));
  const closing = groups.length === 1
    ? roundsFromPlan(singleGroupFinal(rounds[0] ?? { nombre: 'Grupo A', combates: [] }))
    : roundsFromPlan(knockoutPlan(groups.map((_, index) => `1º ${letter(index)}`)));
  return [...rounds, ...closing];
}

function chunkGroups(names: readonly string[]): string[][] {
  if (names.length <= 5) return [[...names]];
  const groups: string[][] = [];
  for (let index = 0; index < names.length; index += 4) {
    const slice = names.slice(index, index + 4);
    if (slice.length === 1 && groups.length > 0) groups[groups.length - 1]?.push(slice[0] ?? '');
    else groups.push(slice);
  }
  return groups.filter((group) => group.length >= 2);
}

function letter(index: number): string {
  return String.fromCharCode(65 + index);
}

function roundRobin(names: readonly string[]): readonly (readonly [string, string])[] {
  const circle = names.length % 2 === 0 ? [...names] : [...names, BYE_LABEL];
  const pairs: (readonly [string, string])[] = [];
  const count = circle.length;
  for (let round = 0; round < count - 1; round++) {
    for (let index = 0; index < count / 2; index++) {
      const left = circle[index] ?? '';
      const right = circle[count - 1 - index] ?? '';
      if (left !== BYE_LABEL && right !== BYE_LABEL) pairs.push([left, right]);
    }
    const fixed = circle[0] ?? '';
    const rotating = circle.slice(1);
    const moved = rotating.pop();
    if (moved) rotating.unshift(moved);
    circle.splice(0, circle.length, fixed, ...rotating);
  }
  return pairs;
}

function knockoutPlan(leaders: readonly string[]): PlanMatch[] {
  if (leaders.length === 0) return [];
  if (leaders.length === 1) {
    return [{ id: 'FINAL-1', round: 'Final de grupos', left: leaders[0] ?? PENDING_LABEL, right: PENDING_LABEL }];
  }
  const size = nextPowerOfTwo(leaders.length);
  const seeded = seedOrder(size).map((seed) => leaders[seed - 1] ?? BYE_LABEL);
  const plan: PlanMatch[] = [];
  let current: readonly (string | Feed)[] = seeded;
  let round = 1;
  while (current.length > 1) {
    const next: Feed[] = [];
    for (let index = 0; index < current.length; index += 2) {
      const id = `KO-R${round}-M${index / 2 + 1}`;
      plan.push({
        id,
        round: current.length === 2 ? 'Final de grupos' : `Cruces · Ronda ${round}`,
        left: current[index] ?? PENDING_LABEL,
        right: current[index + 1] ?? BYE_LABEL,
      });
      next.push({ id, outcome: 'winner' });
    }
    current = next;
    round += 1;
  }
  return plan;
}

function doublePlan(names: readonly string[]): PlanMatch[] {
  const size = nextPowerOfTwo(names.length);
  const seeded = seedOrder(size).map((seed) => names[seed - 1] ?? BYE_LABEL);
  return doublePlanFromSlots(seeded);
}

function doublePlanFromSlots(slots: readonly string[]): PlanMatch[] {
  const winners: PlanMatch[][] = [];
  let current: readonly (string | Feed)[] = slots;
  let round = 1;
  while (current.length > 1) {
    const matches: PlanMatch[] = [];
    const next: Feed[] = [];
    for (let index = 0; index < current.length; index += 2) {
      const id = `WB-R${round}-M${index / 2 + 1}`;
      matches.push({
        id,
        round: `Principal ${round}`,
        left: current[index] ?? PENDING_LABEL,
        right: current[index + 1] ?? BYE_LABEL,
      });
      next.push({ id, outcome: 'winner' });
    }
    winners.push(matches);
    current = next;
    round += 1;
  }

  const plan = winners.flat();
  const first = winners[0] ?? [];
  if (first.length < 2) {
    const only = winners.at(-1)?.[0];
    if (only) {
      plan.push({ id: 'GF-1', round: 'Gran final', left: { id: only.id, outcome: 'winner' }, right: { id: only.id, outcome: 'loser' } });
    }
    return plan;
  }

  let losers: PlanMatch[] = [];
  for (let index = 0; index < first.length; index += 2) {
    const left = first[index];
    const right = first[index + 1];
    if (!left || !right) continue;
    losers.push({
      id: `LB-R1-M${index / 2 + 1}`,
      round: 'Perdedores 1',
      left: { id: left.id, outcome: 'loser' },
      right: { id: right.id, outcome: 'loser' },
    });
  }
  plan.push(...losers);
  let loserRound = 2;
  for (let winnerRound = 1; winnerRound < winners.length; winnerRound++) {
    const dropping = winners[winnerRound] ?? [];
    const drop: PlanMatch[] = losers.map((match, index) => {
      const source = dropping[index ^ 1] ?? dropping[index] ?? dropping[0];
      return {
        id: `LB-R${loserRound}-M${index + 1}`,
        round: `Perdedores ${loserRound}`,
        left: { id: match.id, outcome: 'winner' },
        right: source ? { id: source.id, outcome: 'loser' } : PENDING_LABEL,
      };
    });
    plan.push(...drop);
    loserRound += 1;
    if (drop.length > 1) {
      const folded: PlanMatch[] = [];
      for (let index = 0; index < drop.length; index += 2) {
        const left = drop[index];
        const right = drop[index + 1];
        if (!left || !right) continue;
        folded.push({
          id: `LB-R${loserRound}-M${index / 2 + 1}`,
          round: `Perdedores ${loserRound}`,
          left: { id: left.id, outcome: 'winner' },
          right: { id: right.id, outcome: 'winner' },
        });
      }
      plan.push(...folded);
      losers = folded;
      loserRound += 1;
    } else {
      losers = drop;
    }
  }
  const champion = winners.at(-1)?.[0];
  const challenger = losers[0];
  if (champion && challenger) {
    plan.push({
      id: 'GF-1',
      round: 'Gran final',
      left: { id: champion.id, outcome: 'winner' },
      right: { id: challenger.id, outcome: 'winner' },
    });
  }
  return plan;
}

function roundsFromPlan(plan: readonly PlanMatch[]): TournamentRound[] {
  return materialize(plan, new Map());
}

function materialize(plan: readonly PlanMatch[], previous: ReadonlyMap<string, TournamentMatch>): TournamentRound[] {
  const resolved = new Map<string, { winner: string; loser: string }>();
  const rounds: TournamentRound[] = [];
  for (const item of plan) {
    const izquierda = resolveSlot(item.left, resolved);
    const derecha = resolveSlot(item.right, resolved);
    const prior = previous.get(item.id);
    const kept = prior && samePair(prior, izquierda, derecha) ? prior.ganador : undefined;
    const auto = autoWinner(izquierda, derecha);
    const ganador = auto ?? (kept === 'izquierda' || kept === 'derecha' ? kept : undefined);
    const match: TournamentMatch = { id: item.id, izquierda, derecha, ...(ganador ? { ganador } : {}) };
    const winner = winnerName(match);
    const loser = loserName(match);
    if (winner && loser) resolved.set(item.id, { winner, loser });
    const round = rounds.find((candidate) => candidate.nombre === item.round);
    if (round) round.combates.push(match);
    else rounds.push({ nombre: item.round, combates: [match] });
  }
  return rounds;
}

function resolveSlot(slot: string | Feed, resolved: ReadonlyMap<string, { winner: string; loser: string }>): string {
  if (typeof slot === 'string') return slot;
  return resolved.get(slot.id)?.[slot.outcome] ?? PENDING_LABEL;
}

function samePair(match: TournamentMatch, left: string, right: string): boolean {
  return match.izquierda === left && match.derecha === right;
}

function autoWinner(left: string, right: string): WinnerSide | undefined {
  if (left === BYE_LABEL && playable(right)) return 'derecha';
  if (right === BYE_LABEL && playable(left)) return 'izquierda';
  return undefined;
}

function winnerName(match: TournamentMatch): string | null {
  if (match.ganador === 'izquierda') return match.izquierda;
  if (match.ganador === 'derecha') return match.derecha;
  if (match.ganador && match.ganador === match.izquierda) return match.izquierda;
  if (match.ganador && match.ganador === match.derecha) return match.derecha;
  return null;
}

function loserName(match: TournamentMatch): string | null {
  const winner = winnerName(match);
  if (!winner) return null;
  return winner === match.izquierda ? match.derecha : match.izquierda;
}

function nextPowerOfTwo(count: number): number {
  let size = 1;
  while (size < count) size *= 2;
  return Math.max(2, size);
}
