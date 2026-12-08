import { fireEvent, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../shared/i18n/consoleI18n';
import { StaffChoiceChips } from './StaffChoiceChips';

const OPTIONS = [
  { value: 'pt-BR', label: 'pt-BR' },
  { value: 'en', label: 'en' },
] as const;

function renderChips(props: Partial<Parameters<typeof StaffChoiceChips<'pt-BR' | 'en'>>[0]>) {
  const onToggle = vi.fn();
  render(
    <I18nextProvider i18n={consoleI18n}>
      <StaffChoiceChips
        legend="Idiomas"
        options={OPTIONS}
        selected={['pt-BR']}
        onToggle={onToggle}
        {...props}
      />
    </I18nextProvider>
  );
  return onToggle;
}

describe('StaffChoiceChips', () => {
  beforeAll(async () => {
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  it('uma escolha: rádios de verdade dentro do grupo com a legenda', () => {
    const onToggle = renderChips({});
    expect(screen.getByRole('group', { name: 'Idiomas' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'pt-BR' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'en' }));
    expect(onToggle).toHaveBeenCalledWith('en');
  });

  it('várias escolhas: caixas de marcar', () => {
    renderChips({ multiple: true, selected: ['pt-BR', 'en'] });
    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(2);
  });

  it('erro do esquema traduzido e ligado ao grupo', () => {
    renderChips({ selected: [], error: 'validation.required', hint: 'Escolha um.' });
    expect(screen.getByRole('alert')).toHaveTextContent('Preencha este campo.');
    expect(screen.getByRole('group', { name: 'Idiomas' })).toHaveAccessibleDescription(
      'Preencha este campo. Escolha um.'
    );
    expect(screen.getByRole('radio', { name: 'en' })).toHaveAttribute('aria-invalid', 'true');
  });
});
