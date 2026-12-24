import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getIdTokenUseCase,
  logoutUseCase,
  reauthenticateUseCase,
  reauthenticateWithGoogleUseCase,
} from '../../../auth';
import { userAdapter } from '../../factory';
import { deleteCurrentUserUseCase } from './deleteCurrentUserUseCase';

vi.mock('../../factory', () => ({
  userAdapter: {
    deleteCurrentUser: vi.fn(),
  },
}));

vi.mock('../../../auth', () => ({
  reauthenticateUseCase: vi.fn(),
  reauthenticateWithGoogleUseCase: vi.fn(),
  getIdTokenUseCase: vi.fn(),
  logoutUseCase: vi.fn(),
}));

describe('deleteCurrentUserUseCase', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(logoutUseCase).mockResolvedValue(undefined);
    vi.mocked(getIdTokenUseCase).mockResolvedValue('fresh-token');
  });

  it('conta com senha: reautentica com a senha, renova o token, exclui e desloga', async () => {
    await deleteCurrentUserUseCase('test@example.com', {
      method: 'password',
      password: 'ValidPass123!',
    });

    expect(reauthenticateUseCase).toHaveBeenCalledWith('test@example.com', 'ValidPass123!');
    expect(reauthenticateWithGoogleUseCase).not.toHaveBeenCalled();
    expect(getIdTokenUseCase).toHaveBeenCalledWith(true);
    expect(userAdapter.deleteCurrentUser).toHaveBeenCalledTimes(1);
    expect(logoutUseCase).toHaveBeenCalledTimes(1);
  });

  it('conta só com Google: confirma pelo popup do Google, sem pedir senha', async () => {
    await deleteCurrentUserUseCase('google@example.com', { method: 'google' });

    expect(reauthenticateWithGoogleUseCase).toHaveBeenCalledTimes(1);
    expect(reauthenticateUseCase).not.toHaveBeenCalled();
    expect(userAdapter.deleteCurrentUser).toHaveBeenCalledTimes(1);
  });

  it('conta que entra com código: a sessão nova já prova quem é, e o token é renovado', async () => {
    await deleteCurrentUserUseCase('ana@example.com', { method: 'code' });
    expect(reauthenticateUseCase).not.toHaveBeenCalled();
    expect(reauthenticateWithGoogleUseCase).not.toHaveBeenCalled();
    expect(getIdTokenUseCase).toHaveBeenCalledWith(true);
    expect(userAdapter.deleteCurrentUser).toHaveBeenCalledTimes(1);
  });

  it('popup do Google cancelado: não exclui', async () => {
    vi.mocked(reauthenticateWithGoogleUseCase).mockRejectedValueOnce(
      Object.assign(new Error('closed'), { code: 'auth/popup-closed-by-user' })
    );

    await expect(
      deleteCurrentUserUseCase('google@example.com', { method: 'google' })
    ).rejects.toThrow('closed');
    expect(userAdapter.deleteCurrentUser).not.toHaveBeenCalled();
  });
});
