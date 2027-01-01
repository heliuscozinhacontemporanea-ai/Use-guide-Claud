import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { SignInMethod } from '../../auth';
import { DeleteAccountSection } from './DeleteAccountSection';

const m = vi.hoisted(() => ({ request: vi.fn(), enter: vi.fn() }));
vi.mock('../../auth', async () => ({
  ...(await vi.importActual<object>('../../auth/utils/passwordRequirements')),
  ...(await vi.importActual<object>('../../auth/components/authErrorMapper')),
  ...(await vi.importActual<object>('../../auth/components/AuthErrorMessage')),
  ...(await vi.importActual<object>('../../auth/components/SignInCodeForm')),
  requestSignInCodeUseCase: m.request,
  enterWithSignInCodeUseCase: m.enter,
}));

describe('Excluir conta: provar que é a pessoa (D56)', () => {
  const onDelete = vi.fn();
  const open = (method: SignInMethod) =>
    render(
      <DeleteAccountSection
        email="ana@example.com"
        method={method}
        isPartner={false}
        isLoading={false}
        open
        onOpenChange={vi.fn()}
        onDelete={onDelete}
      />
    );
  const confirm = () => screen.getByRole('button', { name: 'Excluir conta' });
  const typeCode = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Enviar código' }));
    fireEvent.paste(await screen.findByLabelText('Número 1 de 6'), {
      clipboardData: { getData: () => '481902' },
    });
  };

  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    onDelete.mockReset();
    m.request.mockReset().mockResolvedValue({ email: 'ana@example.com', deviceToken: 'd' });
    m.enter.mockReset();
  });

  it('com senha: só libera com a senha digitada', () => {
    open('password');
    expect(confirm()).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Para confirmar, digite sua senha'), {
      target: { value: 'Senha!123' },
    });
    fireEvent.click(confirm());
    expect(onDelete).toHaveBeenCalledWith({ method: 'password', password: 'Senha!123' });
  });

  it('com Google: a janela do Google confirma', () => {
    open('google');
    fireEvent.click(confirm());
    expect(onDelete).toHaveBeenCalledWith({ method: 'google' });
  });

  it('com código: conferir não exclui sozinho, só libera o botão', async () => {
    m.enter.mockResolvedValue({ result: { status: 'ok', passwordRemoved: false }, session: {} });
    open('code');
    expect(confirm()).toBeDisabled();
    await typeCode();
    expect(await screen.findByText(/Código conferido/)).toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(confirm());
    expect(onDelete).toHaveBeenCalledWith({ method: 'code' });
  });

  it('quem não lembra a senha usa o código; errado, o botão continua preso', async () => {
    m.enter.mockResolvedValue({ result: { status: 'wrong', attemptsLeft: 4 }, session: null });
    open('password');
    fireEvent.click(screen.getByRole('button', { name: /Use um código por e-mail/ }));
    await typeCode();
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('4 tentativas'));
    expect(confirm()).toBeDisabled();
  });
});
