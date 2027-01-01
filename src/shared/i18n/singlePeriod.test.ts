import { describe, expect, it } from 'vitest';
import { i18n } from './index';
import { consoleI18n } from './consoleI18n';
import { withSinglePeriod } from './singlePeriod';

describe('data abreviada no fim da frase', () => {
  it('tira só o ponto repetido, e não as reticências', () => {
    expect(withSinglePeriod('Pode responder até 9 de jan..')).toBe('Pode responder até 9 de jan.');
    expect(withSinglePeriod('Até 9 de jan.. Depois, não.')).toBe('Até 9 de jan. Depois, não.');
    expect(withSinglePeriod('Carregando...')).toBe('Carregando...');
    expect(withSinglePeriod('Até 9 de janeiro.')).toBe('Até 9 de janeiro.');
  });

  it('vale para todos os textos do app e do console', () => {
    for (const instance of [i18n, consoleI18n]) {
      instance.addResource('pt-BR', 'translation', 'teste.data', 'Até {{date}}.');
      const t = instance.getFixedT('pt-BR') as unknown as (key: string, values: object) => string;
      expect(t('teste.data', { date: '9 de jan.' })).toBe('Até 9 de jan.');
    }
  });
});
