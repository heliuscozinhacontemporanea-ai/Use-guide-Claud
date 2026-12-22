import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { i18n } from '../../shared/i18n';
import { PhoneInputField, type PhoneInputFieldRef } from './PhoneInputField';

function Harness({
  initialDdi = '+55',
  initialPhone = '',
  required = false,
  error,
  fieldRef,
}: {
  initialDdi?: string;
  initialPhone?: string;
  required?: boolean;
  error?: string;
  fieldRef?: React.Ref<PhoneInputFieldRef>;
}) {
  const [ddi, setDdi] = useState(initialDdi);
  const [phone, setPhone] = useState(initialPhone);
  return (
    <>
      <label htmlFor="phone-under-test">Telefone</label>
      <PhoneInputField
        ref={fieldRef}
        id="phone-under-test"
        ddi={ddi}
        phone={phone}
        onDdiChange={setDdi}
        onPhoneChange={setPhone}
        required={required}
        error={error}
      />
    </>
  );
}

function openCountries() {
  // O Radix abre o menu no pointerdown, não no click.
  const trigger = screen.getByRole('button', { name: i18n.t('common.phone.chooseCountry') });
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
}

describe('PhoneInputField (B55)', () => {
  it('o rótulo de fora nomeia o campo do número, e o DDI tem nome próprio', () => {
    render(<Harness />);
    expect(screen.getByLabelText('Telefone')).toHaveAttribute('type', 'tel');
    expect(screen.getByRole('textbox', { name: i18n.t('common.phone.countryCode') })).toHaveValue(
      '+55'
    );
  });

  it('aplica a máscara brasileira enquanto a pessoa digita e para no 11º dígito', () => {
    render(<Harness />);
    const input = screen.getByLabelText('Telefone');
    fireEvent.change(input, { target: { value: '889' } });
    expect(input).toHaveValue('(88) 9');
    fireEvent.change(input, { target: { value: '889999900001234' } });
    expect(input).toHaveValue('(88) 99999-0000');
  });

  it('DDI aceita só dígitos e ganha o +', () => {
    render(<Harness />);
    const ddi = screen.getByRole('textbox', { name: i18n.t('common.phone.countryCode') });
    fireEvent.change(ddi, { target: { value: '35a1' } });
    expect(ddi).toHaveValue('+351');
  });

  it('a lista mostra o país no idioma ativo e troca o DDI', async () => {
    render(<Harness />);
    openCountries();
    const portugal = new Intl.DisplayNames([i18n.language], { type: 'region' }).of('PT') ?? 'PT';
    fireEvent.click(
      await screen.findByRole('menuitem', {
        name: i18n.t('common.phone.countryOption', { country: portugal, code: '+351' }),
      })
    );
    expect(screen.getByRole('textbox', { name: i18n.t('common.phone.countryCode') })).toHaveValue(
      '+351'
    );
  });

  it('validar sem número, quando obrigatório, mostra a mensagem traduzida e marca o campo', () => {
    const ref = createRef<PhoneInputFieldRef>();
    render(<Harness required fieldRef={ref} />);
    let valid = true;
    act(() => {
      valid = ref.current?.validate() ?? true;
    });
    expect(valid).toBe(false);
    expect(screen.getByRole('alert')).toHaveTextContent(i18n.t('common.phone.required'));
    const input = screen.getByLabelText('Telefone');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(i18n.t('common.phone.required'));
    expect(input).toHaveFocus();
  });

  it('número brasileiro incompleto avisa ao sair do campo e some quando fica completo', () => {
    render(<Harness />);
    const input = screen.getByLabelText('Telefone');
    fireEvent.change(input, { target: { value: '8899990000' } });
    fireEvent.blur(input);
    expect(screen.getByRole('alert')).toHaveTextContent(i18n.t('common.phone.invalid'));
    fireEvent.change(input, { target: { value: '88999990000' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('mostra o erro do formulário quando o campo não tem erro próprio', () => {
    render(<Harness error="account.validation.phoneInvalid" />);
    expect(screen.getByRole('alert')).toHaveTextContent(i18n.t('account.validation.phoneInvalid'));
    expect(screen.getByLabelText('Telefone')).toHaveClass('border-danger');
  });

  it('usa os tokens dos outros campos, sem cor fixa', () => {
    render(<Harness />);
    for (const input of screen.getAllByRole('textbox').concat(screen.getByLabelText('Telefone'))) {
      expect(input).toHaveClass('bg-surface', 'border-line', 'text-ink', 'rounded-xl');
      expect(input.className).not.toMatch(/white/);
    }
  });
});
