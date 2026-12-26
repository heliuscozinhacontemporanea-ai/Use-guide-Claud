import { describe, expect, it } from 'vitest';
import type { TranslatedText } from '../types/translatedText';
import {
  localesToTranslate,
  parseTranslatedText,
  settleTranslation,
  translatedTextFor,
  translationQueueFor,
  writeTranslatedText,
} from './translatedText';

const NOW = '2026-12-26T12:00:00.000Z';
const write = (text: string, previous?: TranslatedText, locale: 'pt-BR' | 'en' | 'fr' = 'pt-BR') =>
  writeTranslatedText(previous, { locale, text });

function original(): TranslatedText {
  const text = write('Inclui água e capacete');
  if (!text) throw new Error('texto vazio');
  return text;
}

function translated(): TranslatedText {
  const text = original();
  const translation = (value: string) => ({
    text: value,
    sourceHash: text.source.hash,
    updatedAt: NOW,
  });
  return {
    ...text,
    translations: { en: translation('Water and helmet'), fr: translation('Eau et casque') },
  };
}

describe('texto traduzido (AGENTS.md §12.6)', () => {
  it('guarda o original com o hash; vazio apaga; espaços e quebras não mudam o hash', () => {
    expect(original()).toMatchObject({
      source: { locale: 'pt-BR', text: 'Inclui água e capacete' },
      translations: {},
    });
    expect(write('   ')).toBeUndefined();
    expect(write(' Linha 1\r\nLinha 2 ')?.source.hash).toBe(write('Linha 1\nLinha 2')?.source.hash);
  });

  it('salvar sem mudar o que estava na tela não troca o original pela tradução', () => {
    const saved = translated();
    expect(write('Inclui água e capacete', saved)).toBe(saved);
    expect(write('Water and helmet', saved, 'en')).toBe(saved);
  });

  it('editar noutro idioma faz dele o original, sem as traduções antigas', () => {
    expect(write('Water, helmet and photos', translated(), 'en')).toMatchObject({
      source: { locale: 'en', text: 'Water, helmet and photos' },
      translations: {},
    });
  });

  it('mostra a tradução em dia; velha ou ausente, o original', () => {
    const text = translated();
    expect(translatedTextFor(text, 'en')).toBe('Water and helmet');
    const stale = { ...text, source: { ...text.source, text: 'Só água', hash: 'outro' } };
    expect(translatedTextFor(stale, 'en')).toBe('Só água');
    expect(localesToTranslate(text)).toEqual([]);
    expect(localesToTranslate(stale)).toEqual(['en', 'fr']);
  });

  it('entra na fila só quando falta tradução', () => {
    expect(translationQueueFor(original(), NOW)).toEqual({
      translationDueAt: NOW,
      translationAttempts: 0,
    });
    expect(translationQueueFor(translated(), NOW).translationDueAt).toBeNull();
    expect(translationQueueFor(undefined, NOW).translationDueAt).toBeNull();
  });

  it('a rodada grava a tradução, marca nova tentativa ou descarta quando o texto mudou', () => {
    const text = original();
    const { translations } = translated();
    const done = { status: 'translated' as const, sourceHash: text.source.hash, translations };
    expect(settleTranslation(text, done)).toEqual({
      text: { ...text, translations },
      translationDueAt: null,
      translationAttempts: 0,
    });
    expect(settleTranslation(write('Texto novo'), done)).toBeNull();
    expect(settleTranslation(undefined, done)).toBeNull();
    expect(settleTranslation(text, { status: 'failed', retryAt: NOW, attempts: 3 })).toEqual({
      translationDueAt: NOW,
      translationAttempts: 3,
    });
  });

  it('do banco, só o formato certo vira texto', () => {
    expect(parseTranslatedText(translated())).toEqual(translated());
    for (const raw of [undefined, null, 'texto', { 'pt-BR': 'x' }, { source: { text: 'x' } }]) {
      expect(parseTranslatedText(raw)).toBeUndefined();
    }
    const spanish = { source: { locale: 'es', text: 'x', hash: 'h' }, translations: {} };
    expect(parseTranslatedText(spanish)).toBeUndefined();
  });
});
