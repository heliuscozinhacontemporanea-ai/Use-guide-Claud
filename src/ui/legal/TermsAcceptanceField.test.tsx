import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../shared/i18n';
import { TEST_FEES } from '../../test/platformFees';
import { TermsAcceptanceField } from './TermsAcceptanceField';

describe('TermsAcceptanceField (D15)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('o link abre os termos sem marcar a caixa; marcar avisa o formulário', async () => {
    const onChange = vi.fn();
    render(<TermsAcceptanceField audience="buyer" checked={false} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'termos e a política de cancelamento' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Compras, cancelamento e reembolso')).toBeTruthy();
    expect(screen.getAllByText(/Direito de arrependimento/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByText('Fechar'));
    // A folha sai com animação; até sair, o resto da tela fica escondido do leitor de tela (Radix).
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('checkbox'));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('termos do parceiro mostram as taxas vindas do backend', () => {
    render(
      <TermsAcceptanceField
        audience="partner"
        checked={false}
        onChange={() => {}}
        fees={TEST_FEES}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'termos do parceiro' }));
    expect(screen.getByText(/R\$\s5,00 para preços até R\$\s49,99/)).toBeTruthy();
    expect(
      screen.getByText(/de R\$\s50,00 em diante, 10% em ingressos e entradas e 15% em passeios/)
    ).toBeTruthy();
    expect(screen.getByText(/A taxa de transação é sempre do comprador/)).toBeTruthy();
    expect(screen.getByText(/multa de 20%/)).toBeTruthy();
  });
});
