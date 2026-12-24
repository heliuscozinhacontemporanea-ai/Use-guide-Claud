import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { ApiRequestError } from '../../../shared/infrastructure/firebase/apiResponse';
import type { LoginChoice } from '../../../shared/stores/useUIStore';
import { readPendingSignInCode } from '../utils/pendingSignInCode';
import { LoginModal } from './LoginModal';

const CHOICE: LoginChoice = {
  kind: 'booking',
  title: 'Passeio de buggy',
  details: 'Sáb., 9 de jan. · 08:00 · 3 pessoas',
};
const EMAIL = 'ana@example.com';

describe('Entrar com código por e-mail (D56, telas e1 a e3)', () => {
  const requestCode = vi.fn();
  const enterWithCode = vi.fn();
  const loginWithGoogle = vi.fn();
  const onClose = vi.fn();

  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    vi.resetAllMocks();
    localStorage.clear();
    requestCode.mockImplementation(async (email: string) => ({
      email,
      deviceToken: 'aparelho',
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
    }));
  });
  afterEach(() => vi.useRealTimers());

  const open = (choice: LoginChoice | null = null, isOpen = true) => (
    <LoginModal
      actions={{
        login: vi.fn(),
        signUp: vi.fn(),
        loginWithGoogle,
        forgotPassword: vi.fn(),
        requestCode,
        enterWithCode,
      }}
      isOpen={isOpen}
      onClose={onClose}
      choice={choice}
      renderTerms={() => null}
    />
  );
  const box = (n: number) => screen.getByLabelText(`Número ${n} de 6`) as HTMLInputElement;
  const paste = (code: string) =>
    fireEvent.paste(box(1), { clipboardData: { getData: () => code } });
  const askCode = async () => {
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: EMAIL } });
    fireEvent.click(screen.getByRole('button', { name: 'Receber código' }));
    await screen.findByRole('heading', { name: 'Digite o código' });
  };

  it('mostra a escolha guardada e entra com o código certo', async () => {
    enterWithCode.mockResolvedValue({ status: 'ok', passwordRemoved: false });
    render(open(CHOICE));
    expect(screen.getByRole('dialog', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByText('Passeio de buggy')).toBeInTheDocument();
    expect(screen.getByText('Sáb., 9 de jan. · 08:00 · 3 pessoas')).toBeInTheDocument();
    await askCode();
    expect(screen.getByText(EMAIL)).toBeInTheDocument();
    paste('481 902');
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(enterWithCode).toHaveBeenCalledWith(
      expect.objectContaining({ email: EMAIL, deviceToken: 'aparelho' }),
      '481902'
    );
    expect(readPendingSignInCode()).toBeNull();
  });

  it('código errado: diz quantas tentativas restam, e digitar recomeça sem gastar outra', async () => {
    enterWithCode.mockResolvedValue({ status: 'wrong', attemptsLeft: 3 });
    render(open());
    await askCode();
    paste('111111');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Código errado. Você ainda tem 3 tentativas.'
    );
    expect(box(1)).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(document.activeElement).toBe(box(1)));
    fireEvent.change(box(1), { target: { value: '14' } });
    expect([box(1).value, box(2).value]).toEqual(['4', '']);
    expect(document.activeElement).toBe(box(2));
    expect(enterWithCode).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('no singular, e depois da quinta só com outro código', async () => {
    enterWithCode
      .mockResolvedValueOnce({ status: 'wrong', attemptsLeft: 1 })
      .mockResolvedValueOnce({ status: 'exhausted' });
    render(open());
    await askCode();
    paste('111111');
    expect(await screen.findByText(/Você ainda tem 1 tentativa\./)).toBeInTheDocument();
    paste('222222');
    expect(await screen.findByText(/só com um código novo/)).toBeInTheDocument();
    expect(box(1)).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar outro código' }));
    expect(await screen.findByText(/Enviamos outro código/)).toBeInTheDocument();
    expect(box(1)).toBeEnabled();
    expect(box(1).value).toBe('');
    expect(requestCode).toHaveBeenCalledTimes(2);
  });

  it('sem internet ao conferir: "Tentar de novo" repete o mesmo código', async () => {
    enterWithCode
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce({ status: 'ok', passwordRemoved: false });
    render(open());
    await askCode();
    paste('481902');
    expect(await screen.findByText(i18n.t('auth.errors.network'))).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(enterWithCode.mock.calls.map(([, code]) => code)).toEqual(['481902', '481902']);
  });

  it('pedir outro só depois de 1 minuto', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(open());
    await askCode();
    expect(screen.getByText(/peça outro em 1:00|peça outro em 0:5/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'peça outro' })).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(61_000));
    fireEvent.click(screen.getByRole('button', { name: 'peça outro' }));
    await waitFor(() => expect(requestCode).toHaveBeenCalledTimes(2));
  });

  it('app recarregado: volta no código; "Trocar o e-mail" esquece o pedido e mantém o endereço', async () => {
    const { unmount } = render(open(CHOICE));
    await askCode();
    expect(readPendingSignInCode()).toMatchObject({ sheetOpen: true, choice: CHOICE });
    unmount();
    expect(readPendingSignInCode()).toMatchObject({ sheetOpen: false });
    render(open());
    expect(screen.getByRole('heading', { name: 'Digite o código' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Trocar o e-mail' }));
    expect(await screen.findByLabelText('E-mail')).toHaveValue(EMAIL);
    expect(readPendingSignInCode()).toBeNull();
  });

  it('limite de pedidos e envio fora do ar são explicados; a senha continua disponível', async () => {
    requestCode.mockRejectedValueOnce(new ApiRequestError('SIGN_IN_CODE_LIMIT'));
    render(open());
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: EMAIL } });
    fireEvent.click(screen.getByRole('button', { name: 'Receber código' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Você pediu muitos códigos');
    fireEvent.click(screen.getByRole('button', { name: 'Entrar com senha' }));
    expect(await screen.findByPlaceholderText('Sua senha')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Seu e-mail cadastrado')).toHaveValue(EMAIL);
    fireEvent.click(screen.getByRole('button', { name: 'Entrar com código' }));
    expect(await screen.findByRole('button', { name: 'Receber código' })).toBeInTheDocument();
  });

  it('e-mail incompleto não pede código', async () => {
    render(open());
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'ana@' } });
    fireEvent.click(screen.getByRole('button', { name: 'Receber código' }));
    expect(await screen.findByText('Confira o formato do e-mail.')).toBeInTheDocument();
    expect(requestCode).not.toHaveBeenCalled();
  });
});
