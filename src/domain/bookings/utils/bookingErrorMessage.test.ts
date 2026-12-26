import { beforeAll, describe, expect, it } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { getBookingErrorMessage } from './bookingErrorMessage';

describe('getBookingErrorMessage', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('vendas pausadas: o comprador não vê o motivo, e o parceiro vê onde resolver', () => {
    const blocked = new Error('SELLER_ACCOUNT_BLOCKED');
    expect(getBookingErrorMessage(blocked)).toMatch(/estão pausadas\. Nada foi cobrado/);
    expect(getBookingErrorMessage(blocked, 'partner')).toMatch(/dívida vencida\. Pague em Dívidas/);
  });

  it('código sem texto próprio do parceiro usa o texto comum; código sem texto, o aviso geral', () => {
    const notFound = new Error('NOT_FOUND');
    expect(getBookingErrorMessage(notFound, 'partner')).toBe(getBookingErrorMessage(notFound));
    expect(getBookingErrorMessage(new Error('X_Y'), 'partner')).toBe(
      getBookingErrorMessage(new Error('INTERNAL_ERROR'))
    );
  });
});
