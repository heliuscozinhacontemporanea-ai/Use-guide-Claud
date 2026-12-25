import { describe, expect, it } from 'vitest';
import { ticketErrorsPtBR } from '../../../../src/shared/i18n/ticketErrorsResources';
import { usernamePtBR } from '../../../../src/shared/i18n/usernameResources';
import { TicketingDomainError, type TicketingErrorCode } from './ticketingDomainError';
import { TICKETING_STATUS_BY_CODE, ticketingHttpError } from './ticketingHttpError';

const codes = Object.keys(TICKETING_STATUS_BY_CODE) as TicketingErrorCode[];
/** Acesso, dado inexistente e entrada inválida: a tela mostra o texto da ação que falhou. */
const GENERIC = ['INVALID_ARGUMENT', 'FORBIDDEN', 'NOT_FOUND', 'UNPROCESSABLE_ENTITY'];
/** Traduzidos no aviso de confirmação do e-mail e no formulário de transferência. */
const ELSEWHERE = [
  'EMAIL_NOT_VERIFIED',
  ...Object.keys(usernamePtBR.transfer.errors),
  ...Object.keys(usernamePtBR.transfer.link.errors),
];

describe('ticketingHttpError', () => {
  it('cada código sai com o status do mapa, sem perder a mensagem', () => {
    for (const code of codes) {
      expect(ticketingHttpError(new TicketingDomainError(code, 'x'))).toEqual({
        status: TICKETING_STATUS_BY_CODE[code],
        code,
        message: 'x',
      });
    }
  });

  it('erro sem código conhecido fica para o 500 de quem chama', () => {
    expect(ticketingHttpError(new Error('x'))).toBeNull();
    expect(ticketingHttpError(Object.assign(new Error('x'), { code: 14 }))).toBeNull();
  });

  it('todo código que a pessoa vê tem texto na tela, e nenhum texto sobra', () => {
    const translated = Object.keys(ticketErrorsPtBR);
    // A compra e o reembolso de ingresso também mostram a recusa que vem do pagamento.
    const needed = [
      ...codes.filter((code) => !GENERIC.includes(code) && !ELSEWHERE.includes(code)),
      'PAYMENT_DISPUTED',
    ];
    expect([...translated].sort()).toEqual([...needed].sort());
  });
});
