import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useStepHistory } from '../../../ui/hooks/useStepHistory';

vi.mock('../application/usecases/quoteBookingUseCase', () => ({ quoteBookingUseCase: vi.fn() }));

import { useBookingPay } from './useBookingPay';

const SELECTION = { offerId: 'o1', slotId: 's1', lines: [] };

describe('fim da reserva', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('"Ver minhas reservas" abre a página pedida: os passos saem do histórico antes', async () => {
    const { result } = renderHook(() => ({
      pay: useBookingPay(SELECTION),
      steps: useStepHistory<'select' | 'details'>('oferta-1', 'select'),
    }));
    act(() => result.current.steps.go('details'));
    act(() => result.current.pay.open());
    const open = vi.fn(() => window.history.pushState(null, '', '/?menu=reservas'));

    act(() => result.current.pay.restart(result.current.steps.leave, open));

    await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
    // O `history.go` dos passos já aconteceu: nada mais desfaz a página aberta.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(window.location.search).toBe('?menu=reservas');
    expect(result.current.pay.paying).toBe(false);
    expect(result.current.steps.step).toBe('select');
  });
});
