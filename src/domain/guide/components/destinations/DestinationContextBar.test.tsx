import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import { useDestinationContextStore } from '../../stores/destinationContextStore';
import { DestinationContextBar } from './DestinationContextBar';

describe('DestinationContextBar (D37 item 8)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    useDestinationContextStore.setState({ slug: null });
  });

  it('mostra o destino atual e o total; trocar de destino fecha a folha', async () => {
    render(<DestinationContextBar count={0} />);
    expect(screen.getByText('Nenhuma opção')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Todos os destinos/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Preá' }));
    expect(useDestinationContextStore.getState().slug).toBe('prea');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('button', { name: /Preá/ })).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('em francês o nome do destino fica numa linha e, sem espaço, o número de opções desce', async () => {
    await i18n.changeLanguage('fr');
    render(<DestinationContextBar count={2} />);
    const destination = screen.getByRole('button', { name: /Toutes les destinations/ });
    expect(destination).toHaveClass('whitespace-nowrap');
    expect(destination.parentElement).toHaveClass('flex-wrap');
    expect(screen.getByText('2 options')).toHaveClass('whitespace-nowrap', 'ml-auto');
  });

  it('sem o total (carregando, erro ou sem internet), o número não aparece: "Nenhuma opção" seria falso', () => {
    render(<DestinationContextBar />);
    expect(screen.getByRole('button', { name: /Todos os destinos/ })).toBeInTheDocument();
    expect(screen.queryByText(/opç/)).toBeNull();
  });
});
