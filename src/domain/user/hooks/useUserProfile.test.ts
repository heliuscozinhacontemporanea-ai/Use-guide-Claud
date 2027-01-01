import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUserProfile } from './useUserProfile';

const m = vi.hoisted(() => ({
  account: { user: { uid: 'ana', email: 'ana@example.com' }, profile: null as unknown },
  refreshProfile: vi.fn(),
  update: vi.fn(),
}));
vi.mock('../context/AccountContext', () => ({
  useAccount: () => ({ ...m.account, refreshProfile: m.refreshProfile }),
}));
vi.mock('../application/usecases/updateCurrentUserUseCase', () => ({
  updateCurrentUserUseCase: m.update,
}));
vi.mock('../application/usecases/deleteCurrentUserUseCase', () => ({
  deleteCurrentUserUseCase: vi.fn(),
}));
vi.mock('../application/usecases/updatePasswordUseCase', () => ({
  updatePasswordUseCase: vi.fn(),
}));

describe('useUserProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.account.profile = null;
  });

  it('conta criada agora: o nome aparece quando o perfil é gravado, sem reabrir o menu', async () => {
    const { result, rerender } = renderHook(() => useUserProfile());
    expect(result.current.userData.firstName).toBe('');
    m.account.profile = {
      firstName: 'Novo',
      lastName: 'Usuário',
      createdAt: '2026-12-24T12:00:00.000Z',
    };
    rerender();
    await waitFor(() =>
      expect(result.current.userData).toEqual({
        firstName: 'Novo',
        lastName: 'Usuário',
        phone: '',
      })
    );
    expect(result.current.memberSince).toBe('2026-12-24T12:00:00.000Z');
  });

  it('salvar atualiza o perfil do app inteiro; recusado, avisa e mantém o que foi digitado', async () => {
    m.account.profile = { firstName: 'Ana', lastName: 'Lima' };
    const { result } = renderHook(() => useUserProfile());
    act(() => result.current.setUserData({ firstName: 'Bia', lastName: 'Lima', phone: '' }));
    expect(await act(() => result.current.updateProfile())).toBe(true);
    expect(m.update).toHaveBeenCalledWith({ firstName: 'Bia', lastName: 'Lima', phone: '' });
    expect(m.refreshProfile).toHaveBeenCalledTimes(1);

    m.update.mockRejectedValueOnce(new Error('sem rede'));
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    expect(await act(() => result.current.updateProfile())).toBe(false);
    expect(result.current.message).toEqual({
      type: 'error',
      text: 'account.feedback.profileError',
    });
    expect(result.current.userData.firstName).toBe('Bia');
  });
});
