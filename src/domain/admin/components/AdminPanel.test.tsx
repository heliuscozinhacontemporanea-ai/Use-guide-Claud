import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { UserRole } from '../../auth';

const auth = vi.hoisted(() => ({ value: { user: null as unknown, loading: true } }));
vi.mock('../../auth', async (original) => ({
  ...(await original<typeof import('../../auth')>()),
  useAuthContext: () => auth.value,
}));
vi.mock('../../../shared/hooks/useLocalizedRouting', () => ({
  useLocalizedRouting: () => ({ goTo: vi.fn() }),
}));
vi.mock('../hooks/useAdminStats', () => ({
  useAdminStats: () => ({ stats: null, error: null, isLoading: true, reload: vi.fn() }),
}));
vi.mock('../hooks/useAdminPartners', () => ({
  useAdminPartners: () => ({
    partners: [],
    error: null,
    isLoading: false,
    reload: vi.fn(),
    patchPartner: vi.fn(),
    removePartner: vi.fn(),
  }),
}));

import { AdminDispatcher } from './AdminDispatcher';

describe('painel do admin abre com moldura (D40)', () => {
  beforeEach(async () => {
    // As abas rolam até a ativa; o jsdom não rola.
    Element.prototype.scrollIntoView = vi.fn();
    await i18n.changeLanguage('pt-BR');
  });

  it('conferindo a credencial: título, abas e skeleton, sem spinner nem texto fixo', () => {
    auth.value = { user: null, loading: true };
    const { container } = render(<AdminDispatcher />);
    expect(screen.getByRole('heading', { name: i18n.t('adminPanel.title') })).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: i18n.t('adminPanel.tabsLabel') })
    ).toHaveAttribute('inert');
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(container.querySelector('.animate-spin')).toBeNull();
    expect(screen.queryByText(/Verificando Credenciais/i)).toBeNull();
  });

  it('admin com relatórios carregando: skeleton no formato dos cartões', () => {
    auth.value = { user: { uid: 'a1', role: UserRole.ADMIN }, loading: false };
    const { container } = render(<AdminDispatcher />);
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(container.querySelector('.animate-spin')).toBeNull();
  });

  it('conta sem papel de admin: aviso traduzido com volta ao guia', async () => {
    auth.value = { user: { uid: 'u1', role: UserRole.USER }, loading: false };
    render(<AdminDispatcher />);
    expect(screen.getByText(i18n.t('pages.adminOnly'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: i18n.t('pages.backHome') })).toBeInTheDocument();
    await i18n.changeLanguage('fr');
    expect(
      await screen.findByText('Ce tableau de bord est réservé à l’équipe Use Guide.')
    ).toBeTruthy();
  });
});
