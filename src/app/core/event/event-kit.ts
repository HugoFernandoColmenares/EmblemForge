import { loadVersioned, saveVersioned } from '@core/services/local-store';

const EVENT_KEY = 'emblemforge.event';
const TITLE_LIMIT = 80;
const EMBLEM_LIMIT = 450_000;

export interface EventKit {
  readonly title: string;
  readonly gules: string;
  readonly or: string;
  readonly emblemName: string;
  readonly emblemDataUrl: string | null;
}

export const EMPTY_EVENT_KIT: EventKit = {
  title: '',
  gules: '#9e2a20',
  or: '#c9a227',
  emblemName: '',
  emblemDataUrl: null,
};

export function loadEventKit(): EventKit {
  return loadVersioned(EVENT_KEY, 1, parseKit) ?? EMPTY_EVENT_KIT;
}

export function saveEventKit(kit: EventKit): EventKit {
  const next: EventKit = {
    title: kit.title.trim().slice(0, TITLE_LIMIT),
    gules: hex(kit.gules, EMPTY_EVENT_KIT.gules),
    or: hex(kit.or, EMPTY_EVENT_KIT.or),
    emblemName: kit.emblemName.slice(0, 80),
    emblemDataUrl: kit.emblemDataUrl && kit.emblemDataUrl.length <= EMBLEM_LIMIT ? kit.emblemDataUrl : null,
  };
  saveVersioned(EVENT_KEY, 1, next);
  return next;
}

function parseKit(data: unknown): EventKit | null {
  if (typeof data !== 'object' || data === null) return null;
  const record = data as Partial<EventKit>;
  if (typeof record.title !== 'string') return null;
  return {
    title: record.title.slice(0, TITLE_LIMIT),
    gules: hex(record.gules, EMPTY_EVENT_KIT.gules),
    or: hex(record.or, EMPTY_EVENT_KIT.or),
    emblemName: typeof record.emblemName === 'string' ? record.emblemName.slice(0, 80) : '',
    emblemDataUrl: typeof record.emblemDataUrl === 'string' && record.emblemDataUrl.startsWith('data:image/') ? record.emblemDataUrl : null,
  };
}

function hex(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}
