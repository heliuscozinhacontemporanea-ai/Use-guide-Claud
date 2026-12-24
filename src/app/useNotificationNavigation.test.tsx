import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { NotificationLink } from '../domain/notifications';
import { useNotificationNavigation } from './useNotificationNavigation';

function setup(url = '/') {
  const openMenu = vi.fn();
  const { result } = renderHook(
    () => ({ go: useNotificationNavigation(openMenu), search: useLocation().search }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
      ),
    }
  );
  return { openMenu, result };
}

describe('para onde cada aviso leva (D25, D54)', () => {
  it('resposta do atendimento abre direto a conversa', () => {
    const { openMenu, result } = setup();
    act(() => result.current.go({ screen: 'support_case', id: 'c1' } as NotificationLink));
    expect(openMenu).toHaveBeenCalledWith('support-cases', { sub: 'c1' });
    expect(result.current.search).toBe('');
  });

  it('compras abrem no menu, sem página interna', () => {
    const { openMenu, result } = setup();
    act(() => result.current.go({ screen: 'purchases' } as NotificationLink));
    expect(openMenu).toHaveBeenCalledWith('purchases', { pay: undefined });
  });

  it('compra que espera pagamento abre em Compras, já com ela (D56)', () => {
    const { openMenu, result } = setup();
    act(() =>
      result.current.go({ screen: 'purchases', id: 'ticket_order:o1' } as NotificationLink)
    );
    expect(openMenu).toHaveBeenCalledWith('purchases', { pay: 'ticket_order:o1' });
  });

  it('aviso do parceiro abre o painel e fecha o de administração', () => {
    const { openMenu, result } = setup('/?admin=1');
    act(() => result.current.go({ screen: 'partner' } as NotificationLink));
    expect(openMenu).not.toHaveBeenCalled();
    const params = new URLSearchParams(result.current.search);
    expect(params.get('partner')).toBe('1');
    expect(params.has('admin')).toBe(false);
  });
});
