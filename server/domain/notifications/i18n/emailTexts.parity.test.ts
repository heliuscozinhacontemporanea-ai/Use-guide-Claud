import { describe, expect, it } from 'vitest';
import { EMAIL_TEXTS_PT_BR } from './emailTexts';
import { EMAIL_TEXTS_EN } from './emailTexts.en';
import { EMAIL_TEXTS_FR } from './emailTexts.fr';

function flat(value: object, prefix = ''): Record<string, string> {
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, item]) =>
      typeof item === 'string'
        ? [[`${prefix}${key}`, item]]
        : Object.entries(flat(item as object, `${prefix}${key}.`))
    )
  );
}
const variables = (text: string) => (text.match(/\{\{\w+\}\}/g) ?? []).sort();

describe('textos dos e-mails nos 3 idiomas (AGENTS.md §12.2)', () => {
  it.each([
    ['en', EMAIL_TEXTS_EN],
    ['fr', EMAIL_TEXTS_FR],
  ])('%s tem as mesmas chaves e as mesmas variáveis', (_, texts) => {
    const source = flat(EMAIL_TEXTS_PT_BR);
    const other = flat(texts);
    expect(Object.keys(other).sort()).toEqual(Object.keys(source).sort());
    for (const [key, text] of Object.entries(source)) {
      expect([key, variables(other[key] ?? '')]).toEqual([key, variables(text)]);
    }
  });
});
