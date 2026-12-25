import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({
  confirming: false,
  value: {
    user: { uid: 'u1', isAnonymous: false } as unknown,
    profile: { firstName: 'Ana', username: null } as unknown,
    loading: false,
    refreshProfile: vi.fn(),
  },
}));

vi.mock('../domain/user', () => ({
  useAccount: () => auth.value,
  UsernameOnboardingDialog: () => <div>escolha-do-arroba</div>,
}));

vi.mock('../domain/auth', () => ({ useEmailVerificationPromptOpen: () => auth.confirming }));

import { useUIStore } from '../shared/stores/useUIStore';
import { UsernameGate } from './UsernameGate';

describe('@ obrigatório (D21)', () => {
  it('pede o @ para conta logada com nome salvo e sem @', () => {
    render(<UsernameGate />);
    expect(screen.getByText('escolha-do-arroba')).toBeTruthy();
  });

  it('avisa a compra em espera: primeiro o @, depois a confirmação do e-mail (D56)', () => {
    const waiting = () => useUIStore.getState().accountStepOpen;
    const before = auth.value;
    const { rerender } = render(<UsernameGate />);
    expect(waiting()).toBe(true);
    auth.value = { ...before, profile: { firstName: 'Ana', username: 'ana' } };
    auth.confirming = true;
    rerender(<UsernameGate />);
    expect(waiting()).toBe(true);
    auth.confirming = false;
    rerender(<UsernameGate />);
    expect(waiting()).toBe(false);
    auth.value = before;
  });

  it('no meio de uma compra espera: só abre quando ela termina (D57)', () => {
    act(() => useUIStore.getState().setUsernameWaits(true));
    render(<UsernameGate />);
    expect(screen.queryByText('escolha-do-arroba')).toBeNull();
    expect(useUIStore.getState().accountStepOpen).toBe(false);
    act(() => useUIStore.getState().setUsernameWaits(false));
    expect(screen.getByText('escolha-do-arroba')).toBeTruthy();
  });

  it('não pede para quem já tem @, sem login ou antes do nome ser salvo', () => {
    auth.value = { ...auth.value, profile: { firstName: 'Ana', username: 'ana' } };
    const { rerender } = render(<UsernameGate />);
    expect(screen.queryByText('escolha-do-arroba')).toBeNull();
    auth.value = { ...auth.value, profile: { firstName: '', username: null } };
    rerender(<UsernameGate />);
    expect(screen.queryByText('escolha-do-arroba')).toBeNull();
    auth.value = { ...auth.value, user: null };
    rerender(<UsernameGate />);
    expect(screen.queryByText('escolha-do-arroba')).toBeNull();
  });
});
