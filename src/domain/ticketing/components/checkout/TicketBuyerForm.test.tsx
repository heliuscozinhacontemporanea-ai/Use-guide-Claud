import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { TicketCheckoutState } from '../../hooks/useTicketCheckout';
import { TicketBuyerForm } from './TicketBuyerForm';

function setup(lots: Array<{ id: string; name: string; quantity: number }>) {
  const setHolder = vi.fn();
  render(
    <TicketBuyerForm
      checkout={
        {
          buyer: { name: 'Ana Souza', setName: vi.fn() },
          selectedItems: lots.map(({ quantity, ...ticketType }) => ({ ticketType, quantity })),
          holders: {},
          setHolder,
        } as unknown as TicketCheckoutState
      }
    />
  );
  return setHolder;
}

describe('TicketBuyerForm (D54, B131, D56)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('pede só nomes, sem e-mail; o primeiro ingresso é de quem compra', () => {
    const setHolder = setup([{ id: 'tt1', name: 'Pista', quantity: 2 }]);
    expect(screen.getByLabelText('Nome completo')).toHaveValue('Ana Souza');
    expect(screen.queryByLabelText('Nome no ingresso 1')).toBeNull();
    expect(screen.queryByLabelText(/e-mail/i)).toBeNull();
    const second = screen.getByLabelText('Nome no ingresso 2');
    // Em branco, sai no nome de quem compra.
    expect(second).toHaveValue('');
    expect(second).toHaveAttribute('placeholder', 'Ana Souza');
    fireEvent.change(second, { target: { value: 'Caio' } });
    expect(setHolder).toHaveBeenCalledWith('tt1_1', 'Caio');
  });

  it('com mais de um lote, cada nome diz de qual ingresso é', () => {
    setup([
      { id: 'tt1', name: 'Pista', quantity: 1 },
      { id: 'tt2', name: 'Camarote', quantity: 1 },
    ]);
    expect(screen.getByLabelText('Nome no ingresso 2 · Camarote')).toBeTruthy();
  });
});
