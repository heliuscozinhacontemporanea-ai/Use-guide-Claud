import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePanelOpening } from './usePanelOpening';

const prefetchPartnerPanelUseCase = vi.fn();
vi.mock('../domain/partners', () => ({
  prefetchPartnerPanelUseCase: (uid: string) => prefetchPartnerPanelUseCase(uid),
}));
const prefetchChunk = vi.fn();
vi.mock('../ui/lazy/loadChunk', () => ({ prefetchChunk: (load: unknown) => prefetchChunk(load) }));
vi.mock('./lazy/screens', () => ({ loadAdminPanel: 'admin', loadPartnerPortal: 'partner' }));

interface ProbeProps {
  isPartner?: boolean;
  isAdmin?: boolean;
  refreshProfile?: () => Promise<unknown>;
}

function Probe({ isPartner = false, isAdmin = false, refreshProfile }: ProbeProps) {
  const panel = usePanelOpening({
    uid: 'u1',
    isPartner,
    isAdmin,
    refreshProfile: refreshProfile ?? (() => Promise.resolve()),
  });
  const { search } = useLocation();
  return (
    <div>
      <span data-testid="where">{search}</span>
      <span data-testid="partner">{String(panel.isPartnerPortalOpen)}</span>
      <span data-testid="admin">{String(panel.isAdminOpen)}</span>
      <button type="button" onClick={panel.openPanel}>
        painel
      </button>
      <button type="button" onPointerDown={panel.prefetchPanel}>
        intenção
      </button>
      <button type="button" onClick={() => void panel.openPartnerPortalAfterSignup()}>
        cadastro
      </button>
    </div>
  );
}

const renderAt = (url: string, props: ProbeProps = {}) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Probe {...props} />
    </MemoryRouter>
  );

describe('usePanelOpening', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('o parceiro abre o painel na hora e a folha do Perfil sai por trás depois', () => {
    renderAt('/?menu=main', { isPartner: true });
    fireEvent.click(screen.getByRole('button', { name: 'painel' }));
    expect(screen.getByTestId('where').textContent).toBe('?menu=main&partner=1');
    expect(screen.getByTestId('partner').textContent).toBe('true');
    act(() => vi.advanceTimersByTime(850));
    expect(screen.getByTestId('where').textContent).toBe('?partner=1');
  });

  it('o admin abre o painel do admin', () => {
    renderAt('/', { isAdmin: true });
    fireEvent.click(screen.getByRole('button', { name: 'painel' }));
    expect(screen.getByTestId('admin').textContent).toBe('true');
    expect(screen.getByTestId('partner').textContent).toBe('false');
  });

  it('quem não tem papel de parceiro ou admin não abre painel nenhum', () => {
    renderAt('/?menu=main');
    fireEvent.click(screen.getByRole('button', { name: 'painel' }));
    act(() => vi.advanceTimersByTime(850));
    expect(screen.getByTestId('where').textContent).toBe('?menu=main');
  });

  it('o toque no atalho começa a carregar o código e os dados do painel do parceiro', () => {
    renderAt('/', { isPartner: true });
    fireEvent.pointerDown(screen.getByRole('button', { name: 'intenção' }));
    expect(prefetchChunk).toHaveBeenCalledWith('partner');
    expect(prefetchPartnerPanelUseCase).toHaveBeenCalledWith('u1');
  });

  it('depois do cadastro, relê o perfil antes de abrir o painel no lugar do Seja parceiro', async () => {
    const refreshProfile = vi.fn(() => Promise.resolve());
    renderAt('/?partners=1&menu=main', { refreshProfile });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'cadastro' }));
    });
    expect(refreshProfile).toHaveBeenCalledOnce();
    expect(screen.getByTestId('where').textContent).toBe('?partner=1');
  });
});
