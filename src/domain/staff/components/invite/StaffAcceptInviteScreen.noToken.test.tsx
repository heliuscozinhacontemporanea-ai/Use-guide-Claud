import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../shared/i18n/consoleI18n';

// Arquivo próprio: o convite é lido uma vez por carga da página (o módulo guarda a leitura).
window.history.replaceState(null, '', '/convite#curto-demais');
const { StaffAcceptInviteScreen } = await import('./StaffAcceptInviteScreen');

describe('Convite (CV1) com o link cortado', () => {
  beforeAll(async () => {
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  it('explica que o link está incompleto e não mostra o formulário', () => {
    render(
      <I18nextProvider i18n={consoleI18n}>
        <StaffAcceptInviteScreen />
      </I18nextProvider>
    );
    expect(
      screen.getByText('Este link está incompleto. Abra de novo o link inteiro que você recebeu.')
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Seu nome na equipe')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();
    expect(window.location.hash).toBe('');
  });
});
