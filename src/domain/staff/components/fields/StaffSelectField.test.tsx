import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { I18nextProvider } from 'react-i18next';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../shared/i18n/consoleI18n';
import { StaffSelectField } from './StaffSelectField';

const LONG = 'Responsável T. (você) · Responsável do produto';

function Options() {
  return (
    <>
      <option value="" disabled>
        Escolha quem cuida
      </option>
      <option value="me">{LONG}</option>
      <option value="rui">Rui P. · Líder de atendimento</option>
    </>
  );
}

function Controlled({ onPick }: { onPick: (value: string) => void }) {
  const [value, setValue] = useState('');
  return (
    <StaffSelectField
      id="owner"
      label="Quem passa a cuidar"
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        onPick(event.target.value);
      }}
      error={value ? undefined : 'handover.missing'}
    >
      <Options />
    </StaffSelectField>
  );
}

function InForm({ onSubmit }: { onSubmit: (values: { ownerUid: string }) => void }) {
  const form = useForm({ defaultValues: { ownerUid: 'rui' } });
  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <StaffSelectField id="owner" label="Dono do grupo" registration={form.register('ownerUid')}>
        <Options />
      </StaffSelectField>
      <button type="submit">Salvar</button>
    </form>
  );
}

const shownText = (select: HTMLElement) =>
  select.parentElement?.querySelector('[aria-hidden="true"] span')?.textContent;

describe('StaffSelectField', () => {
  beforeAll(async () => {
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  it('mostra a escolha inteira por cima da lista do sistema, sem duplicar para o leitor de tela', () => {
    const onPick = vi.fn();
    render(
      <I18nextProvider i18n={consoleI18n}>
        <Controlled onPick={onPick} />
      </I18nextProvider>
    );
    const select = screen.getByRole('combobox', { name: 'Quem passa a cuidar' });
    expect(shownText(select)).toBe('Escolha quem cuida');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAccessibleDescription('Escolha quem passa a cuidar deste grupo.');
    expect(select.parentElement?.querySelector('[aria-hidden="true"]')).toHaveClass(
      'text-ink-muted'
    );

    fireEvent.change(select, { target: { value: 'me' } });
    expect(onPick).toHaveBeenCalledWith('me');
    expect(shownText(select)).toBe(LONG);
    expect(select.parentElement?.querySelector('[aria-hidden="true"]')).toHaveClass('text-ink');
    expect(select).toHaveAttribute('aria-invalid', 'false');
  });

  it('no formulário: começa no valor salvo, mostra a troca e envia o valor novo', async () => {
    const onSubmit = vi.fn();
    render(
      <I18nextProvider i18n={consoleI18n}>
        <InForm onSubmit={onSubmit} />
      </I18nextProvider>
    );
    const select = screen.getByRole('combobox', { name: 'Dono do grupo' });
    expect(select).toHaveValue('rui');
    expect(shownText(select)).toBe('Rui P. · Líder de atendimento');

    fireEvent.change(select, { target: { value: 'me' } });
    expect(shownText(select)).toBe(LONG);
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ ownerUid: 'me' });
  });
});
