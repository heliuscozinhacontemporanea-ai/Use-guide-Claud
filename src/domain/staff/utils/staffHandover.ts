import type {
  StaffGroupOwnerChoices,
  StaffHandoverSubject,
  StaffHandoverView,
} from '../types/staffConsole';

/** O servidor recusou porque os grupos mudaram enquanto a pessoa escolhia (D46 regra 3). */
export type StaffHandoverConflict = { kind: 'added'; groups: string[] } | { kind: 'changed' };

/** A escolha de quem passa a cuidar, de uma página de desligar, encerrar papel ou tirar. */
export interface StaffHandoverState {
  view: StaffHandoverView | null;
  loading: boolean;
  error: string | null;
  choices: StaffGroupOwnerChoices;
  /** Grupos sem escolha depois de tentar seguir: mostram o erro no campo. */
  missing: string[];
  /** Grupos que chegaram depois de a página abrir ("novo"). */
  fresh: string[];
  conflict: StaffHandoverConflict | null;
}

export const EMPTY_STAFF_HANDOVER: StaffHandoverState = {
  view: null,
  loading: true,
  error: null,
  choices: {},
  missing: [],
  fresh: [],
  conflict: null,
};

/** Chave estável do assunto, para não reler a cada render (o objeto chega novo toda vez). */
export function staffHandoverKey(subject: StaffHandoverSubject): string {
  if ('uid' in subject) return `uid:${subject.uid}`;
  if ('grantId' in subject) return `grant:${subject.grantId}`;
  return 'all';
}

export function staffHandoverSubject(key: string): StaffHandoverSubject {
  if (key.startsWith('uid:')) return { uid: key.slice('uid:'.length) };
  if (key.startsWith('grant:')) return { grantId: key.slice('grant:'.length) };
  return {};
}

/**
 * A lista nova do servidor. As escolhas feitas continuam enquanto o grupo e a pessoa escolhida continuam
 * na lista; depois de uma recusa (`conflict`), os grupos que chegaram vêm primeiro, marcados como novos.
 */
export function mergeStaffHandover(
  previous: StaffHandoverState,
  next: StaffHandoverView,
  conflict: boolean
): StaffHandoverState {
  const ids = new Set(next.groups.map((group) => group.id));
  const candidates = new Set(next.candidates.map((candidate) => candidate.uid));
  const choices = Object.fromEntries(
    Object.entries(previous.choices).filter(
      ([groupId, uid]) => ids.has(groupId) && candidates.has(uid)
    )
  );
  const before = new Set(previous.view?.groups.map((group) => group.id) ?? []);
  const added = conflict ? next.groups.filter((group) => !before.has(group.id)) : [];
  const fresh = new Set([
    ...previous.fresh.filter((id) => ids.has(id)),
    ...added.map((group) => group.id),
  ]);
  return {
    view: {
      ...next,
      groups: [
        ...next.groups.filter((group) => fresh.has(group.id)),
        ...next.groups.filter((group) => !fresh.has(group.id)),
      ],
    },
    loading: false,
    error: null,
    choices,
    missing: previous.missing.filter((id) => ids.has(id) && !choices[id]),
    fresh: [...fresh],
    conflict: conflict
      ? added.length > 0
        ? { kind: 'added', groups: added.map((group) => group.name) }
        : { kind: 'changed' }
      : null,
  };
}

/** Grupos ainda sem quem cuide, na ordem da tela. */
export function staffHandoverMissing(state: StaffHandoverState): string[] {
  return (state.view?.groups ?? [])
    .filter((group) => !state.choices[group.id])
    .map((group) => group.id);
}

/** O que vai ao servidor: só os grupos da lista atual. */
export function staffHandoverChoices(state: StaffHandoverState): StaffGroupOwnerChoices {
  return Object.fromEntries(
    (state.view?.groups ?? []).flatMap((group) => {
      const uid = state.choices[group.id];
      return uid ? [[group.id, uid]] : [];
    })
  );
}
