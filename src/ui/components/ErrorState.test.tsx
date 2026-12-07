import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../shared/i18n';
import { ErrorState } from './ErrorState';

describe('ErrorState', () => {
  afterEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('anuncia o erro e o botão sai no idioma ativo (AGENTS.md §12.3)', async () => {
    await i18n.changeLanguage('fr');
    const onRetry = vi.fn();
    render(<ErrorState message="Impossible de charger." onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger.');
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('usa os tokens do tema e os raios da escala (DESIGN.md P1, P5)', () => {
    render(<ErrorState message="Falhou." onRetry={vi.fn()} />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('rounded-card');
    expect(alert.className).not.toMatch(/rounded-\[|white\/|amber|teal/);
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toHaveAttribute(
      'type',
      'button'
    );
  });
});
