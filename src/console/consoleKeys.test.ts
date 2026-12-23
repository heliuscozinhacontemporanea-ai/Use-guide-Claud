import { describe, expect, it } from 'vitest';
import { consolePtBR } from '../shared/i18n/consoleResources';

// O `t` do console não é tipado pelas chaves (instância própria, D44): este teste faz o papel do
// `npm run typecheck` do app (AGENTS.md §12.2 regra 3) para as chaves escritas por extenso.
const sources = import.meta.glob(
  [
    './**/*.tsx',
    './**/*.ts',
    '../domain/staff/**/*.tsx',
    '../domain/staff/**/*.ts',
    '../domain/audit/**/*.tsx',
    '../domain/audit/**/*.ts',
    '../domain/casework/**/*.tsx',
    '../domain/casework/**/*.ts',
    '../ui/console/**/*.tsx',
    '!./**/*.test.*',
    '!../ui/**/*.test.*',
    '!../domain/**/*.test.*',
  ],
  { query: '?raw', import: 'default', eager: true }
) as Record<string, string>;

const KEY = String.raw`[a-zA-Z]+\.[a-zA-Z0-9_.]+`;
const LITERAL_KEYS = [
  new RegExp(String.raw`\bt\(\s*'(${KEY})'`, 'g'),
  // `t(done ? 'a.b' : 'a.c')`
  new RegExp(String.raw`\bt\(\s*[\w.!]+\s*\?\s*'(${KEY})'\s*:\s*'(${KEY})'`, 'g'),
  new RegExp(`i18nKey="(${KEY})"`, 'g'),
  // Mensagens de esquema e rótulos passados por chave (`error: 'validation.required'`).
  new RegExp(String.raw`\b(?:error|title|legend|heading|submitLabel):\s*'(${KEY})'`, 'g'),
];

function resolve(key: string): unknown {
  const parts = key.split('.');
  let node: unknown = consolePtBR;
  for (let index = 0; index < parts.length; index += 1) {
    if (!node || typeof node !== 'object') return undefined;
    const record = node as Record<string, unknown>;
    // Chaves com ponto no nome (ex.: `auditActions['staff.invite.create']`) ficam num nível só.
    const rest = parts.slice(index).join('.');
    if (rest in record) return record[rest];
    node = record[parts[index] ?? ''];
  }
  return node;
}

function exists(key: string): boolean {
  // Listas e partes lidas com `returnObjects` também contam.
  if (resolve(key) !== undefined) return true;
  return ['_one', '_other'].every((suffix) => typeof resolve(`${key}${suffix}`) === 'string');
}

describe('chaves do console', () => {
  it('toda chave escrita por extenso existe em pt-BR (e, pelo teste de paridade, em en e fr)', () => {
    const missing = Object.entries(sources).flatMap(([file, text]) =>
      LITERAL_KEYS.flatMap((pattern) =>
        [...text.matchAll(pattern)]
          .flatMap((match) => match.slice(1))
          .filter((key): key is string => Boolean(key) && !exists(key ?? ''))
          .map((key) => `${file}: ${key}`)
      )
    );
    expect(missing).toEqual([]);
  });

  it('o teste lê as telas do console', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50);
  });
});
