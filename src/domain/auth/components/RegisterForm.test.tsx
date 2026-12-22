import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { RegisterForm } from './RegisterForm';

function setup() {
  const signUp = vi.fn().mockResolvedValue({});
  render(
    <RegisterForm
      onSuccess={vi.fn()}
      onSwitchToLogin={vi.fn()}
      signUp={signUp}
      apiError={null}
      setApiError={vi.fn()}
      isLoading={false}
      setIsLoading={vi.fn()}
      onOpenTerms={vi.fn()}
    />
  );
  const type = (id: string, value: string) => {
    const input = document.getElementById(id);
    if (!input) throw new Error(`campo ${id} não encontrado`);
    fireEvent.change(input, { target: { value } });
  };
  type('register-first-name', 'Ana');
  type('register-last-name', 'Lima');
  type('register-email', 'ana@useguide.test');
  type('register-password', 'Senha@2026');
  type('register-confirm-password', 'Senha@2026');
  const submit = () =>
    fireEvent.click(screen.getByRole('button', { name: i18n.t('auth.register.submit') }));
  return { signUp, type, submit };
}

describe('RegisterForm: telefone em E.164 (B109)', () => {
  it('cria a conta com o telefone no formato internacional', async () => {
    const { signUp, type, submit } = setup();
    type('register-phone-field', '85999990000');
    submit();
    await waitFor(() =>
      expect(signUp).toHaveBeenCalledWith(
        'ana@useguide.test',
        'Senha@2026',
        'Ana',
        'Lima',
        '+5585999990000'
      )
    );
  });

  it('número pela metade pede para conferir, e não "informe o telefone"', async () => {
    const { signUp, type, submit } = setup();
    type('register-phone-field', '8599');
    submit();
    expect(await screen.findByRole('alert')).toHaveTextContent(i18n.t('common.phone.invalid'));
    expect(signUp).not.toHaveBeenCalled();
  });

  it('sem telefone, pede o telefone', async () => {
    const { signUp, submit } = setup();
    submit();
    expect(await screen.findByRole('alert')).toHaveTextContent(i18n.t('common.phone.required'));
    expect(signUp).not.toHaveBeenCalled();
  });
});
