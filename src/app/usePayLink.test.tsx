import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { notificationPath } from '../../server/domain/notifications/utils/notificationPath';
import { readPayTarget, usePayLink } from './usePayLink';

const setup = (url: string) =>
  renderHook(() => ({ link: usePayLink(), location: useLocation() }), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={[{ pathname: '/', search: url, state: { menuStep: true } }]}>
        {children}
      </MemoryRouter>
    ),
  });

describe('compra aberta pelo aviso (D56)', () => {
  it('lê a compra e tira da URL, sem perder o resto nem a volta do menu', () => {
    const { result } = setup('?menu=purchases&pay=ticket_order:ord-1');
    expect(result.current.link.target).toEqual({
      referenceType: 'ticket_order',
      referenceId: 'ord-1',
    });
    expect(result.current.location.search).toBe('?menu=purchases');
    expect(result.current.location.state).toEqual({ menuStep: true });
    act(() => result.current.link.done());
    expect(result.current.link.target).toBeNull();
  });

  it('valor fora do formato é ignorado', () => {
    expect(readPayTarget('plan:1')).toBeNull();
    expect(readPayTarget('booking:../x')).toBeNull();
    expect(readPayTarget(null)).toBeNull();
    expect(setup('?pay=xx').result.current.link.target).toBeNull();
  });

  it('entende o caminho que o servidor põe no aviso', () => {
    const path = notificationPath({ screen: 'purchases', id: 'booking:bk_1' });
    const params = new URL(path, 'https://x.test').searchParams;
    expect(readPayTarget(params.get('pay'))).toEqual({
      referenceType: 'booking',
      referenceId: 'bk_1',
    });
  });
});
