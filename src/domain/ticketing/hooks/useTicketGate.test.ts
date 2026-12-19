import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '../../../shared/infrastructure/firebase/apiResponse';
import { i18n } from '../../../shared/i18n';
import { useTicketGate } from './useTicketGate';

vi.mock('../utils/offlineTicketVerifier', () => ({ verifyAndConsumeOfflineQrToken: vi.fn() }));

const refused = new ApiRequestError('CONFLICT', 'Este ingresso já entrou.');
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

  it('em pt-BR, mostra a frase do servidor', async () => {
    await i18n.changeLanguage('pt-BR');
    await expect(evaluateWith(refused)).resolves.toMatchObject({
      tone: 'danger',
      message: 'Este ingresso já entrou.',
    });
  });

  it('em fr, mostra o texto traduzido, nunca a frase em português nem o código', async () => {
    await i18n.changeLanguage('fr');
    await expect(evaluateWith(refused)).resolves.toMatchObject({
      tone: 'danger',
      message: i18n.t('ticketGate.failed'),
    });
    expect(i18n.t('ticketGate.failed')).toBe('Impossible de valider le billet. Réessayez.');
  });

  it('erro sem frase do servidor mostra o texto traduzido', async () => {
    await i18n.changeLanguage('pt-BR');
    await expect(evaluateWith(new ApiRequestError('INTERNAL_ERROR'))).resolves.toMatchObject({
      message: i18n.t('ticketGate.failed'),
    });
  });
});
