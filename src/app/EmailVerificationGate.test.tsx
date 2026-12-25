import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const account = vi.hoisted(() => ({
  profile: { firstName: 'Ana', username: null as string | null },
}));

vi.mock('../domain/user', () => ({
  useAccount: () => ({
    user: { uid: 'u1', isAnonymous: false },
    profile: account.profile,
    loading: false,
  }),
}));
vi.mock('../domain/auth', () => ({
  EmailVerificationPrompt: () => <div>confirme-seu-email</div>,
}));

import { useUIStore } from '../shared/stores/useUIStore';
import { EmailVerificationGate } from './EmailVerificationGate';

const prompt = () => screen.queryByText('confirme-seu-email');

describe('confirmação do e-mail (D22)', () => {
  afterEach(() => act(() => useUIStore.getState().setUsernameWaits(false)));

  it('fora de uma compra, vem depois do @', () => {
    account.profile = { firstName: 'Ana', username: null };
    const { rerender } = render(<EmailVerificationGate />);
    expect(prompt()).toBeNull();
    account.profile = { firstName: 'Ana', username: 'ana' };
    rerender(<EmailVerificationGate />);
    expect(prompt()).not.toBeNull();
  });

  it('no meio de uma compra, vem antes: sem ela não dá para pagar (D57)', () => {
    account.profile = { firstName: 'Ana', username: null };
    act(() => useUIStore.getState().setUsernameWaits(true));
    render(<EmailVerificationGate />);
    expect(prompt()).not.toBeNull();
  });
});
