import { describe, expect, it } from 'vitest';
import { apiErrorText } from './apiErrorText';

const serverError = { code: 'CONFLICT', serverMessage: 'Os últimos ingressos acabaram.' };

describe('apiErrorText', () => {
  it('em pt-BR, mostra a frase do servidor quando ela veio', () => {
    expect(apiErrorText(serverError, 'Não deu certo.', 'pt-BR')).toBe(
      'Os últimos ingressos acabaram.'
    );
    expect(apiErrorText(serverError, 'Não deu certo.', 'pt')).toBe(
      'Os últimos ingressos acabaram.'
    );
  });

  it('em en e fr, mostra o texto traduzido da ação, nunca a frase em português', () => {
    expect(apiErrorText(serverError, 'It didn’t work.', 'en')).toBe('It didn’t work.');
    expect(apiErrorText(serverError, 'Ça n’a pas marché.', 'fr-FR')).toBe('Ça n’a pas marché.');
  });

  it('sem frase do servidor (rede, SDK, erro comum), mostra o texto da ação', () => {
    expect(apiErrorText(new TypeError('Failed to fetch'), 'Não deu certo.', 'pt-BR')).toBe(
      'Não deu certo.'
    );
    expect(apiErrorText(new Error('Usuário não autenticado'), 'Não deu certo.', 'pt-BR')).toBe(
      'Não deu certo.'
    );
    expect(apiErrorText({ serverMessage: '' }, 'Não deu certo.', 'pt-BR')).toBe('Não deu certo.');
    expect(apiErrorText(null, 'Não deu certo.', 'pt-BR')).toBe('Não deu certo.');
  });
});
