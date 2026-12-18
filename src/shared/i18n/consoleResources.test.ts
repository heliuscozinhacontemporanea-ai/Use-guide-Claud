import { describe, expect, it } from 'vitest';
import { AUDIT_AREAS } from '../../../server/domain/audit/types/auditEntry';
import type { StaffErrorCode } from '../../../server/domain/staff/errors/staffError';
import { STAFF_PERMISSIONS } from '../../../server/domain/staff/types/staffPermissions';
import { STAFF_ROLE_IDS } from '../../../server/domain/staff/types/staffRoles';
import {
  CONSOLE_AUDIT_AREAS,
  CONSOLE_PERMISSIONS,
  CONSOLE_ROLE_IDS,
  consolePtBR,
} from './consoleResources';
import { consoleEn } from './consoleResources.en';
import { consoleFr } from './consoleResources.fr';

/** Forma do objeto: chaves e tamanho das listas, sem os textos. */
function shapeOf(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shapeOf);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, inner]) => [key, shapeOf(inner)])
    );
  }
  return typeof value;
}

function placeholders(value: unknown, path = ''): string[] {
  if (typeof value === 'string') {
    const names = [...value.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort();
    return [`${path}:${names.join(',')}`];
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, inner]) => placeholders(inner, `${path}.${key}`));
  }
  return [];
}

describe('textos do console', () => {
  it.each([
    ['en', consoleEn],
    ['fr', consoleFr],
  ])('%s tem as mesmas chaves e listas do pt-BR', (_locale, resource) => {
    expect(shapeOf(resource)).toEqual(shapeOf(consolePtBR));
  });

  it.each([
    ['en', consoleEn],
    ['fr', consoleFr],
  ])('%s usa as mesmas variáveis do pt-BR', (_locale, resource) => {
    expect(placeholders(resource).sort()).toEqual(placeholders(consolePtBR).sort());
  });

  it('fr: hora com espaço inseparável ("23 h 59" não quebra no meio da linha)', () => {
    const texts = (value: unknown): string[] =>
      typeof value === 'string'
        ? [value]
        : value && typeof value === 'object'
          ? Object.values(value).flatMap(texts)
          : [];
    expect(texts(consoleFr).filter((text) => /\d h\b/.test(text))).toEqual([]);
  });

  it('papéis, permissões e áreas são os do servidor', () => {
    expect([...CONSOLE_ROLE_IDS]).toEqual([...STAFF_ROLE_IDS]);
    expect([...CONSOLE_PERMISSIONS].sort()).toEqual([...STAFF_PERMISSIONS].sort());
    expect([...CONSOLE_AUDIT_AREAS].sort()).toEqual([...AUDIT_AREAS].sort());
  });
});

describe('erros do servidor', () => {
  // Record exaustivo: código novo no servidor sem texto aqui quebra o typecheck.
  const staffCodes: Record<StaffErrorCode, true> = {
    STAFF_UNAVAILABLE: true,
    FORBIDDEN: true,
    NOT_FOUND: true,
    INVITE_INVALID: true,
    INVITE_ALREADY_PENDING: true,
    STAFF_ALREADY_EXISTS: true,
    ONBOARDING_INCOMPLETE: true,
    MFA_REQUIRED: true,
    STEP_UP_REQUIRED: true,
    SELF_APPROVAL: true,
    SEPARATION_OF_DUTIES: true,
    GRANT_NOT_PENDING: true,
    GRANT_ALREADY_ACTIVE: true,
    GRANT_ALREADY_PENDING: true,
    VERSION_OUTDATED: true,
    APPROVAL_EXPIRED: true,
    END_DATE_INVALID: true,
    SELF_REVIEW: true,
    REVIEW_CLOSED: true,
    NOT_IN_REVIEW: true,
    GROUP_OWNER_INVALID: true,
    OWNED_GROUPS_CHANGED: true,
    TOO_MANY_ACCOUNTS: true,
    INVALID_CURSOR: true,
    INVALID_INPUT: true,
    INVALID_STATE: true,
  };
  const httpCodes = [
    'VALIDATION_ERROR',
    'UNAUTHENTICATED',
    'RATE_LIMITED',
    'INTERNAL_ERROR',
    'APP_CHECK_REQUIRED',
    'APP_CHECK_INVALID',
    'USERNAME_NOT_FOUND',
    'USERNAME_INVALID',
    'AUDIT_INVALID_CURSOR',
  ];

  it('cada código que o console recebe tem texto', () => {
    for (const code of [...Object.keys(staffCodes), ...httpCodes]) {
      expect(consolePtBR.errors[code], code).toBeTruthy();
    }
  });
});
