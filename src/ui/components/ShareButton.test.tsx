import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../shared/i18n';
import { ShareButton } from './ShareButton';

function setNavigator(key: 'share' | 'clipboard', value: unknown) {
  Object.defineProperty(navigator, key, { value, configurable: true });
}

describe('ShareButton', () => {
  const writeText = vi.fn();
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    writeText.mockReset().mockResolvedValue(undefined);
    setNavigator('clipboard', { writeText });
  });
  afterEach(() => setNavigator('share', undefined));

  it('manda a mensagem com o nome do Use Guide, no idioma da pessoa', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const onShared = vi.fn();
    setNavigator('share', share);
    await i18n.changeLanguage('fr');
    render(<ShareButton name="Vila Kalango" onShared={onShared} />);
    fireEvent.click(screen.getByRole('button', { name: 'Partager Vila Kalango' }));
    await waitFor(() => expect(onShared).toHaveBeenCalledOnce());
    expect(share).toHaveBeenCalledWith({
      title: 'Vila Kalango',
      text: 'Découvrez Vila Kalango sur Use Guide',
      url: window.location.href,
    });
  });

  it('sem a folha do sistema, copia o link e avisa', async () => {
    render(<ShareButton name="Vila Kalango" />);
    fireEvent.click(screen.getByRole('button', { name: 'Compartilhar Vila Kalango' }));
    expect(await screen.findByText('Link copiado')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(window.location.href);
  });

  it('fechar a folha sem escolher não copia nem conta como compartilhado', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('fechou', 'AbortError'));
    const onShared = vi.fn();
    setNavigator('share', share);
    render(<ShareButton name="Vila Kalango" onShared={onShared} />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(writeText).not.toHaveBeenCalled();
    expect(onShared).not.toHaveBeenCalled();
  });

  it('se nem copiar der certo, diz isso', async () => {
    writeText.mockRejectedValue(new Error('negado'));
    render(<ShareButton name="Vila Kalango" />);
    fireEvent.click(screen.getByRole('button'));
    expect(await screen.findByText('Não deu para copiar o link')).toBeInTheDocument();
  });
});
