import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '../../../shared/infrastructure/firebase/apiResponse';
import { i18n } from '../../../shared/i18n';
import { useTicketGate } from './useTicketGate';

vi.mock('../utils/offlineTicketVerifier', () => ({ verifyAndConsumeOfflineQrToken: vi.fn() }));

const refused = new ApiRequestError('TICKET_ALREADY_CHECKED_IN', 'Este ingresso já entrou.');
const evaluateWith = async (error: unknown) => {
  const { result } = renderHook(() =>
    useTicketGate({
      occurrenceId: 'oc1',
      performCheckIn: () => Promise.reject(error),
      onOfflineRecorded: () => undefined,
    })
  );
  let outcome: Awaited<ReturnType<typeof result.current.evaluate>> | undefined;
  await act(async () => {
    outcome = await result.current.evaluate({ code: 'ABCD2345' });
  });
  return outcome;
};

describe('useTicketGate: texto da recusa', () => {
  afterEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('em pt-BR, mostra o motivo', async () => {
    await i18n.changeLanguage('pt-BR');
    await expect(evaluateWith(refused)).resolves.toMatchObject({
      tone: 'danger',
      message: 'Este ingresso já entrou.',
    });
  });

  it('em fr, mostra o motivo traduzido, nunca a frase em português nem o código', async () => {
    await i18n.changeLanguage('fr');
    await expect(evaluateWith(refused)).resolves.toMatchObject({
      tone: 'danger',
      message: 'Ce billet est déjà entré.',
    });
  });

  it('compra contestada no banco: "Não liberar", com o motivo e o que a pessoa pode fazer', async () => {
    await i18n.changeLanguage('pt-BR');
    await expect(evaluateWith(new ApiRequestError('TICKET_DISPUTED'))).resolves.toEqual({
      tone: 'danger',
      message:
        'A compra deste ingresso foi contestada no banco. A entrada fica suspensa até a decisão.',
      hold: {
        headline: 'Não liberar',
        hint: 'Quem quiser entrar pode comprar outro ingresso ou falar com o Use Guide pelo app.',
      },
    });
  });

  it('erro sem frase do servidor mostra o texto traduzido', async () => {
    await i18n.changeLanguage('pt-BR');
    await expect(evaluateWith(new ApiRequestError('INTERNAL_ERROR'))).resolves.toMatchObject({
      message: i18n.t('ticketGate.failed'),
    });
  });
});
