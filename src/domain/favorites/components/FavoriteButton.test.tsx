import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { FavoriteButton } from './FavoriteButton';

const state = vi.hoisted(() => ({
  user: null as { uid: string } | null,
  favorited: false,
  toggle: vi.fn(),
  openLoginModal: vi.fn(),
}));
vi.mock('../../auth', () => ({ useAuthContext: () => ({ user: state.user }) }));
vi.mock('../hooks/useFavorites', () => ({
  useFavorites: () => ({ isFavorited: state.favorited, toggleFavorite: state.toggle }),
}));
vi.mock('../../../shared/stores/useUIStore', () => ({
  useUI: () => ({ openLoginModal: state.openLoginModal }),
}));

const button = <FavoriteButton itemId="it-1" collectionName="items" itemTypeLabel="Passeio" />;

describe('FavoriteButton', () => {
  beforeEach(async () => {
    // O Popover do Radix mede o gatilho; o jsdom não tem ResizeObserver.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    await i18n.changeLanguage('pt-BR');
    state.user = null;
    state.favorited = false;
    state.toggle.mockReset().mockResolvedValue(undefined);
    state.openLoginModal.mockReset();
  });

  it('sem login, explica e abre o acesso', async () => {
    render(button);
    fireEvent.click(screen.getByRole('button', { name: i18n.t('favorites.add') }));
    expect(
      await screen.findByText('Entre na sua conta para salvar nos favoritos.')
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(state.openLoginModal).toHaveBeenCalledOnce();
    expect(state.toggle).not.toHaveBeenCalled();
  });

  it('com login, salva e avisa', async () => {
    state.user = { uid: 'u1' };
    state.toggle.mockImplementation(async () => {
      state.favorited = true;
    });
    render(button);
    fireEvent.click(screen.getByRole('button'));
    expect(await screen.findByText('Salvo')).toBeInTheDocument();
  });

  it('se o servidor recusar, não diz que salvou', async () => {
    state.user = { uid: 'u1' };
    render(button);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(state.toggle).toHaveBeenCalled());
    expect(screen.queryByText('Salvo')).toBeNull();
  });
});
