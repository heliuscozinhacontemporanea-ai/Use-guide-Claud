import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import { CatalogUnavailable } from './CatalogUnavailable';

describe('CatalogUnavailable', () => {
  afterEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('erro: um aviso só, traduzido, com "Tentar novamente"', async () => {
    await i18n.changeLanguage('fr');
    const onRetry = vi.fn();
    render(<CatalogUnavailable error="explore.loadError" onRetry={onRetry} />);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Impossible de charger les options pour le moment.'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('sem erro: o "sem internet", sem botão', () => {
    render(<CatalogUnavailable error={null} onRetry={vi.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sem internetAs opções aparecem assim que a conexão voltar.'
    );
    expect(screen.queryByRole('button')).toBeNull();
  });
});
