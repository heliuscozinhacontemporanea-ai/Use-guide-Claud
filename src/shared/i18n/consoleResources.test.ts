import { describe, expect, it } from 'vitest';
import { AUDIT_AREAS } from '../../../server/domain/audit/types/auditEntry';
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
    expect(placeholders(resource)).toEqual(placeholders(consolePtBR));
  });

  it('papéis, permissões e áreas são os do servidor', () => {
    expect([...CONSOLE_ROLE_IDS]).toEqual([...STAFF_ROLE_IDS]);
    expect([...CONSOLE_PERMISSIONS].sort()).toEqual([...STAFF_PERMISSIONS].sort());
    expect([...CONSOLE_AUDIT_AREAS].sort()).toEqual([...AUDIT_AREAS].sort());
  });
});
