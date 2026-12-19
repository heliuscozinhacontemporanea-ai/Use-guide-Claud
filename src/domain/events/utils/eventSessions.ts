import type { EventSessionDraft } from '../types/eventSession';

const THREE_HOURS_MS = 3 * 60 * 60 * 1000;
const SALES_END_BEFORE_START_MS = 2 * 60 * 60 * 1000;

/** Fim das vendas sugerido (D21): 2 h antes do início, igual ao padrão do servidor. */
export function defaultSalesEndsAt(startsAt: string): string {
  return new Date(new Date(startsAt).getTime() - SALES_END_BEFORE_START_MS).toISOString();
}

/** Ao mudar o início, o fim das vendas no padrão acompanha; escolhido pelo parceiro, fica. */
export function withStartsAt(session: EventSessionDraft, startsAt: string): EventSessionDraft {
  const followsDefault =
    !session.salesEndsAt || session.salesEndsAt === defaultSalesEndsAt(session.startsAt);
  return {
    ...session,
    startsAt,
    ...(followsDefault ? { salesEndsAt: defaultSalesEndsAt(startsAt) } : {}),
  };
}

export interface EventSessionChanges {
  toCreate: EventSessionDraft[];
  toUpdate: Array<EventSessionDraft & { id: string }>;
  toDeleteIds: string[];
}

/** Compara as sessões salvas com as editadas: o que criar, alterar e apagar. */
export function planEventSessionChanges(
  savedIds: string[],
  sessions: EventSessionDraft[]
): EventSessionChanges {
  const keptIds = new Set(sessions.map((session) => session.id).filter(Boolean));
  return {
    toCreate: sessions.filter((session) => !session.id),
    toUpdate: sessions.filter((session): session is EventSessionDraft & { id: string } =>
      Boolean(session.id)
    ),
    toDeleteIds: savedIds.filter((id) => !keptIds.has(id)),
  };
}

export type EventSessionsIssue =
  | { key: 'eventSessions.validation.none' }
  | {
      key:
        | 'eventSessions.validation.missingTimes'
        | 'eventSessions.validation.endBeforeStart'
        | 'eventSessions.validation.capacity';
      n: number;
    };

/** Chave de tradução do primeiro problema encontrado (com o número da data), ou `null` se as datas estão válidas. */
export function validateEventSessions(sessions: EventSessionDraft[]): EventSessionsIssue | null {
  if (sessions.length === 0) return { key: 'eventSessions.validation.none' };
  for (const [index, session] of sessions.entries()) {
    const n = index + 1;
    const start = new Date(session.startsAt).getTime();
    const end = new Date(session.endsAt).getTime();
    if (Number.isNaN(start) || Number.isNaN(end)) {
      return { key: 'eventSessions.validation.missingTimes', n };
    }
    if (end <= start) return { key: 'eventSessions.validation.endBeforeStart', n };
    if (!Number.isInteger(session.capacity) || session.capacity < 1) {
      return { key: 'eventSessions.validation.capacity', n };
    }
  }
  return null;
}

/** Período do evento na agenda: do início da primeira sessão ao término da última. */
export function eventDateRangeFromSessions(sessions: EventSessionDraft[]): {
  date: string;
  endDate: string;
} {
  const starts = sessions.map((session) => new Date(session.startsAt).getTime());
  const ends = sessions.map((session) => new Date(session.endsAt).getTime());
  return {
    date: new Date(Math.min(...starts)).toISOString(),
    endDate: new Date(Math.max(...ends)).toISOString(),
  };
}

/** Sessão sugerida ao adicionar: começa agora e dura três horas. */
export function newEventSessionDraft(now: Date = new Date()): EventSessionDraft {
  return {
    startsAt: now.toISOString(),
    endsAt: new Date(now.getTime() + THREE_HOURS_MS).toISOString(),
    capacity: 100,
    salesEndsAt: defaultSalesEndsAt(now.toISOString()),
  };
}
