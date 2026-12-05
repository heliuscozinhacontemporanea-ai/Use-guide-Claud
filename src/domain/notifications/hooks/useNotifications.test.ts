import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  emit: (_: unknown[]): void => undefined,
  badge: vi.fn(),
}));
vi.mock('../application/usecases/subscribeToNotificationsUseCase', () => ({
  subscribeToNotificationsUseCase: (_uid: string, onData: (data: unknown[]) => void) => {
    m.emit = onData;
    return () => undefined;
  },
}));
vi.mock('../application/usecases/syncAppBadgeUseCase', () => ({ syncAppBadgeUseCase: m.badge }));
vi.mock('../application/usecases/markNotificationAsReadUseCase', () => ({
  markNotificationAsReadUseCase: vi.fn(),
}));
vi.mock('../application/usecases/markAllNotificationsAsReadUseCase', () => ({
  markAllNotificationsAsReadUseCase: vi.fn(),
}));

import { useNotifications } from './useNotifications';

const notification = (id: string, read: boolean) => ({
  id,
  type: 'ticket_received',
  params: { event: 'Luau' },
  link: null,
  read,
  createdAt: '2026-12-01T12:00:00.000Z',
});

describe('marcador no ícone do app acompanha a central (D40)', () => {
  beforeEach(() => m.badge.mockReset());

  it('mostra os não lidos e some quando tudo é lido', () => {
    renderHook(() => useNotifications('u1'));
    expect(m.badge).not.toHaveBeenCalled();
    act(() =>
      m.emit([notification('a', false), notification('b', false), notification('c', true)])
    );
    expect(m.badge).toHaveBeenLastCalledWith(2);
    act(() => m.emit([notification('a', true), notification('b', true)]));
    expect(m.badge).toHaveBeenLastCalledWith(0);
  });

  it('sem conta, o marcador some', () => {
    renderHook(() => useNotifications(undefined));
    expect(m.badge).toHaveBeenLastCalledWith(0);
  });
});
