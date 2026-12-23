import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { TicketCheckoutState } from '../../hooks/useTicketCheckout';
import { TicketBuyerForm } from './TicketBuyerForm';

describe('TicketBuyerForm (D54, B131)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('pede só o nome do comprador e dos titulares, sem e-mail', () => {
    const setHolder = vi.fn();
    render(
      <TicketBuyerForm
        checkout={
          {
            buyer: { name: 'Ana Souza', setName: vi.fn() },
            selectedItems: [{ ticketType: { id: 'tt1', name: 'Pista' }, quantity: 2 }],
            totalQuantity: 2,
            holders: { tt1_1: 'Bia' },
            setHolder,
            isAllFree: true,
          } as unknown as TicketCheckoutState
        }
      />
    );
    expect(screen.getByLabelText('Nome completo')).toHaveValue('Ana Souza');
    const [first, second] = screen.getAllByLabelText('Nome do titular');
    expect(first).toHaveValue('Ana Souza');
    expect(second).toHaveValue('Bia');
    expect(screen.queryByLabelText(/e-mail/i)).toBeNull();
    fireEvent.change(second as HTMLElement, { target: { value: 'Caio' } });
    expect(setHolder).toHaveBeenCalledWith('tt1_1', 'Caio');
  });
});
