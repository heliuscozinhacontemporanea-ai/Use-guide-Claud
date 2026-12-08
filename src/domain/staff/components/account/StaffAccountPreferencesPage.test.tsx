import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ThemeProvider } from '../../../../shared/context/ThemeContext';
import { consoleI18n, consoleI18nReady } from '../../../../shared/i18n/consoleI18n';
import { StaffAccountPreferencesPage } from './StaffAccountPreferencesPage';

function renderPreferences() {
  render(
    <I18nextProvider i18n={consoleI18n}>
      <ThemeProvider>
        <StaffAccountPreferencesPage />
      </ThemeProvider>
    </I18nextProvider>
  );
}

describe('Minha conta › Idioma e tema (EN6)', () => {
  beforeAll(async () => {
    await consoleI18nReady;
  });

  afterEach(async () => {
    await consoleI18n.changeLanguage('pt-BR');
    localStorage.clear();
  });

  it('o idioma vale na hora e fica gravado; os nomes ficam no próprio idioma', async () => {
    await consoleI18n.changeLanguage('pt-BR');
    renderPreferences();
    expect(screen.getByRole('radio', { name: 'Português' })).toBeChecked();
    await act(async () => {
      fireEvent.click(screen.getByRole('radio', { name: 'Français' }));
    });
    // O francês chega sob demanda (AGENTS.md §12.2 regra 2).
    await waitFor(() => expect(consoleI18n.language).toBe('fr'));
    expect(await screen.findByRole('group', { name: 'Langue' })).toBeInTheDocument();
    expect(localStorage.getItem('useguide.locale')).toBe('fr');
  });

  it('o tema troca e fica gravado neste aparelho', async () => {
    await consoleI18n.changeLanguage('pt-BR');
    renderPreferences();
    expect(screen.getByRole('radio', { name: 'escuro' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'claro' }));
    expect(screen.getByRole('radio', { name: 'claro' })).toBeChecked();
    expect(localStorage.getItem('theme')).toBe('light');
  });
});
