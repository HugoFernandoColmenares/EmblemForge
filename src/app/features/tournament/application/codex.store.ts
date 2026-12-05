import { Injectable, effect, signal } from '@angular/core';
import { BYE_LABEL, DEFAULT_PARTICIPANTS, DEFAULT_TOURNAMENT_TITLE, PENDING_LABEL } from '@features/tournament/domain/tournament.data';
import type { StatusMessage } from '@shared/ui/status-message.interface';
import type { Tournament, WinnerPick } from '@features/tournament/domain/tournament.interface';
import {
  assignWinner,
  buildFromText,
  DEFAULT_BRACKET_SEED,
  randomizeWinners,
  validateTournamentJson,
} from '@features/tournament/infrastructure/tournament.engine';
import { errorMessage } from '@shared/util/dom-value';
import { describeJsonError } from '@shared/util/json-error';
import { loadVersioned, saveVersioned } from '@core/services/local-store';

const CODEX_KEY = 'emblemforge.codex';
const TITLE_LIMIT = 80;
const seeded = buildFromText(DEFAULT_PARTICIPANTS, DEFAULT_TOURNAMENT_TITLE, DEFAULT_BRACKET_SEED);
const restored = loadVersioned(CODEX_KEY, 1, (data) => {
  try {
    return validateTournamentJson(data);
  } catch {
    return null;
  }
});
const initial = restored ?? seeded;

function rosterFrom(tournament: Tournament): string {
  const names = tournament.rondas[0]?.combates.flatMap((match) => [match.izquierda, match.derecha]) ?? [];
  return names.filter((name) => name !== BYE_LABEL && name !== PENDING_LABEL).join('\n');
}

@Injectable()
export class CodexStore {
  readonly title = signal(initial.titulo.slice(0, TITLE_LIMIT));
  readonly participants = signal(restored ? rosterFrom(restored) : DEFAULT_PARTICIPANTS);
  readonly tournament = signal<Tournament>(initial);
  readonly jsonText = signal(JSON.stringify(initial, null, 2));
  readonly status = signal<StatusMessage>({ text: 'Cuadro listo en el pergamino.', error: false, source: 'general' });

  constructor() {
    effect((onCleanup) => {
      const tournament = this.tournament();
      const timer = globalThis.setTimeout(() => saveVersioned(CODEX_KEY, 1, tournament), 250);
      onCleanup(() => globalThis.clearTimeout(timer));
    });
  }

  setTitle(value: string): void {
    this.title.set(value.slice(0, TITLE_LIMIT));
  }

  setParticipants(value: string): void {
    this.participants.set(value);
  }

  setJson(value: string): void {
    this.jsonText.set(value);
  }

  generate(): Tournament {
    try {
      return this.replace(buildFromText(this.participants(), this.title()), 'Cuadro generado en el pergamino.');
    } catch (error) {
      this.fail(error, 'generate');
      throw error;
    }
  }

  randomize(): Tournament {
    try {
      return this.replace(randomizeWinners(this.tournament()), 'Suerte echada: vencedores sorteados.');
    } catch (error) {
      this.fail(error, 'generate');
      throw error;
    }
  }

  applyJson(): Tournament {
    try {
      const next = validateTournamentJson(JSON.parse(this.jsonText()));
      this.title.set(next.titulo.slice(0, TITLE_LIMIT));
      return this.replace(next, 'JSON validado y aplicado al pergamino.');
    } catch (error) {
      this.failJson(error);
      throw error;
    }
  }

  loadFile(name: string, raw: string): Tournament {
    try {
      const next = validateTournamentJson(JSON.parse(raw));
      this.title.set(next.titulo.slice(0, TITLE_LIMIT));
      this.jsonText.set(JSON.stringify(next, null, 2));
      return this.replace(next, `Archivo «${name}» cargado.`);
    } catch (error) {
      this.failJson(error);
      throw error;
    }
  }

  pickWinner(pick: WinnerPick): Tournament {
    const next = assignWinner(this.tournament(), pick.roundIndex, pick.matchIndex, pick.side);
    this.tournament.set(next);
    this.jsonText.set(JSON.stringify(next, null, 2));
    return next;
  }

  failExport(error: unknown): void {
    this.status.set({ text: errorMessage(error, 'No se pudo exportar.'), error: true, source: 'general' });
  }

  private replace(next: Tournament, message: string): Tournament {
    this.tournament.set(next);
    this.jsonText.set(JSON.stringify(next, null, 2));
    this.status.set({ text: message, error: false, source: 'general' });
    return next;
  }

  private fail(error: unknown, source: StatusMessage['source']): void {
    this.status.set({ text: errorMessage(error, 'No se pudo actualizar el cuadro.'), error: true, source });
  }

  private failJson(error: unknown): void {
    this.status.set({ text: describeJsonError(error, this.jsonText()), error: true, source: 'json' });
  }
}
