import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { ApiRequestError } from '../../../shared/infrastructure/firebase/apiResponse';
import { checkInByCodeUseCase } from '../application/usecases/checkInByCodeUseCase';
import { useSlotCheckIn } from './useSlotCheckIn';

vi.mock('../application/usecases/checkInByCodeUseCase', () => ({ checkInByCodeUseCase: vi.fn() }));

const refusedWith = async (code: string) => {
  vi.mocked(checkInByCodeUseCase).mockRejectedValueOnce(new ApiRequestError(code));
  const { result } = renderHook(() => useSlotCheckIn('of1', 'sl1', 'tour'));
  let outcome: Awaited<ReturnType<typeof result.current.evaluate>> | undefined;
  await act(async () => {
    outcome = await result.current.evaluate({ code: 'ABC234' });
  });
  return outcome;
};

describe('useSlotCheckIn: recusa do check-in', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });
  afterEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('reserva contestada no banco: "Não liberar", com o motivo e o que a pessoa pode fazer', async () => {
    await expect(refusedWith('BOOKING_DISPUTED')).resolves.toEqual({
      tone: 'danger',
      message: 'Esta reserva foi contestada no banco e fica suspensa até a decisão.',
      hold: {
        headline: 'Não liberar',
        hint: 'Quem quiser ir pode fazer outra reserva ou falar com o Use Guide pelo app.',
      },
    });
  });

  it('em fr, o motivo sai traduzido', async () => {
    await i18n.changeLanguage('fr');
    await expect(refusedWith('BOOKING_DISPUTED')).resolves.toMatchObject({
      hold: { headline: 'Ne pas laisser entrer' },
    });
  });

  it('código errado continua "Entrada recusada", sem a orientação', async () => {
    await expect(refusedWith('INVALID_CHECK_IN_CODE')).resolves.toEqual({
      tone: 'danger',
      message: 'Código incorreto. Confira com o comprador.',
    });
  });
});
