import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { ApiRequestError } from '../../../shared/infrastructure/firebase/apiResponse';
import { ticketErrorText } from './ticketErrorText';

const soldOut = new ApiRequestError('LOT_SOLD_OUT', 'O lote "VIP" está esgotado.');

describe('ticketErrorText', () => {
  afterEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it.each([
    ['pt-BR', 'Este ingresso esgotou. Escolha outro.'],
    ['en', 'This ticket is sold out. Choose another one.'],
    ['fr', 'Ce billet est épuisé. Choisissez-en un autre.'],
  ])('em %s, o motivo sai pelo código', async (language, text) => {
    await i18n.changeLanguage(language);
    expect(ticketErrorText(soldOut, 'falhou', language)).toBe(text);
  });

  it('código sem texto próprio: frase do servidor só em pt-BR, senão o texto da ação', () => {
    const missing = new ApiRequestError('NOT_FOUND', 'Pedido não encontrado.');
    expect(ticketErrorText(missing, 'falhou', 'pt-BR')).toBe('Pedido não encontrado.');
    expect(ticketErrorText(missing, 'échec', 'fr')).toBe('échec');
  });

  it('erro sem código da API não vira chave de tradução', () => {
    expect(ticketErrorText(new TypeError('x is undefined'), 'falhou', 'pt-BR')).toBe('falhou');
    expect(ticketErrorText({ code: 'errors.payment' }, 'falhou', 'pt-BR')).toBe('falhou');
  });
});
