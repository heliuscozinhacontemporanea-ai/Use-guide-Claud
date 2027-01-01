import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../shared/i18n/consoleI18n';
import { ConsoleField } from './ConsoleField';

const registration = {
  name: 'code',
  onChange: async () => undefined,
  onBlur: async () => undefined,
  ref: () => undefined,
};

function renderField(error?: string) {
  render(
    <I18nextProvider i18n={consoleI18n}>
      <ConsoleField id="code" label="Código" registration={registration} error={error} />
    </I18nextProvider>
  );
  return screen.getByLabelText('Código');
}

describe('ConsoleField', () => {
  beforeAll(async () => {
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  it('sem erro: contorno de seleção verde', () => {
    const input = renderField();
    expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(input.className).toContain('focus-visible:ring-teal-400/50');
  });

  it('com erro: borda e contorno de seleção vermelhos, e o erro traduzido ligado ao campo', () => {
    const input = renderField('validation.code');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.className).toContain('border-danger');
    expect(input.className).toContain('focus-visible:ring-danger/40');
    expect(input.className).not.toContain('ring-teal-400');
    expect(screen.getByRole('alert')).toHaveTextContent('Digite os 6 números.');
    expect(input).toHaveAttribute('aria-describedby', 'code-error');
  });
});
