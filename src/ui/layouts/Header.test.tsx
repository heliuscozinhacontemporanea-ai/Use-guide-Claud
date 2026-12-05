import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../shared/i18n';
import { Header } from './Header';

const base = { onSearchClick: vi.fn(), isMenuOpen: false, onMenuToggle: vi.fn() };

describe('Header: página aberta dentro da aba (P18, opção A do d22)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('na raiz da aba mostra o Perfil e o atalho do painel', () => {
    render(
      <Header
        {...base}
        isPartner
        account={{ photoURL: null, displayName: 'Ana', email: null }}
        onAdminOpen={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Abrir meu painel' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Voltar' })).toBeNull();
  });

  it('toque, mouse por cima ou foco no atalho do painel começam a carregar (P12, D40)', () => {
    const onAdminIntent = vi.fn();
    const onAdminOpen = vi.fn();
    render(
      <Header
        {...base}
        isPartner
        account={{ photoURL: null, displayName: 'Ana', email: null }}
        onAdminOpen={onAdminOpen}
        onAdminIntent={onAdminIntent}
      />
    );
    const shortcut = screen.getByRole('button', { name: 'Abrir meu painel' });
    fireEvent.pointerDown(shortcut);
    fireEvent.mouseEnter(shortcut);
    fireEvent.focus(shortcut);
    expect(onAdminIntent).toHaveBeenCalledTimes(3);
    expect(onAdminOpen).not.toHaveBeenCalled();
  });

  it('com página aberta, só o "<" fica à esquerda; a busca continua', () => {
    const onBack = vi.fn();
    render(
      <Header
        {...base}
        isPartner
        account={{ photoURL: null, displayName: 'Ana', email: null }}
        onAdminOpen={vi.fn()}
        onBack={onBack}
      />
    );
    expect(screen.queryByRole('button', { name: 'Abrir menu' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Abrir meu painel' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Abrir busca' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('o "<" fala o idioma ativo', async () => {
    await i18n.changeLanguage('fr');
    render(<Header {...base} onBack={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Retour' })).toBeTruthy();
  });

  it('com a busca em pílula à vista (Explorar), a lupa sai do topo', () => {
    const { rerender } = render(<Header {...base} hideSearch />);
    expect(screen.queryByRole('button', { name: 'Abrir busca' })).toBeNull();
    rerender(<Header {...base} hideSearch={false} />);
    expect(screen.getByRole('button', { name: 'Abrir busca' })).toBeTruthy();
  });

  it('a lupa escondida não recebe Tab; esmaece só com a página rolada, no topo troca na hora', () => {
    const { rerender } = render(<Header {...base} hideSearch />);
    const lupa = screen.getByRole('button', { name: 'Abrir busca', hidden: true });
    expect(lupa).toHaveAttribute('tabindex', '-1');
    expect(lupa.parentElement?.style.transition).toBe('');

    rerender(<Header {...base} hideSearch={false} isScrolled />);
    expect(lupa).not.toHaveAttribute('tabindex');
    expect(lupa.parentElement?.style.transition).toContain('opacity 0.15s');
  });
});
