import { beforeEach, describe, expect, it } from 'vitest';
import { useUIStore } from './useUIStore';

describe('modal de login', () => {
  beforeEach(() => {
    useUIStore.getState().closeLoginModal();
  });

  it('abre na entrada com Google ou código por padrão', () => {
    useUIStore.getState().openLoginModal();
    expect(useUIStore.getState()).toMatchObject({ isLoginModalOpen: true, loginModalTab: 'entry' });
  });

  it('a escolha aparece só para quem veio pagar', () => {
    const choice = { kind: 'ticket' as const, title: 'Luau', details: '2 ingressos' };
    useUIStore.getState().openLoginForChoice(choice);
    expect(useUIStore.getState()).toMatchObject({ loginModalTab: 'entry', loginChoice: choice });
    useUIStore.getState().openPasswordLogin();
    expect(useUIStore.getState()).toMatchObject({ loginModalTab: 'login', loginChoice: null });
  });

  it('"solicitar novo link" abre direto em recuperação de senha', () => {
    useUIStore.getState().openPasswordRecovery();
    expect(useUIStore.getState()).toMatchObject({
      isLoginModalOpen: true,
      loginModalTab: 'forgot',
    });
    useUIStore.getState().openLoginModal();
    expect(useUIStore.getState().loginModalTab).toBe('entry');
  });
});
