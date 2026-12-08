import { act, fireEvent, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../shared/i18n/consoleI18n';
import type { InMemoryStaffConsoleApi } from '../../adapters/inMemoryStaffConsoleApi';
import type { InMemoryStaffSession } from '../../adapters/inMemoryStaffSession';

const fakes = vi.hoisted(() => ({
  session: null as unknown as InMemoryStaffSession,
  api: null as unknown as InMemoryStaffConsoleApi,
}));
vi.mock('../../factory', () => ({
  getStaffSession: () => fakes.session,
  getStaffConsoleApi: () => fakes.api,
}));

const TOKEN = 'a'.repeat(20) + 'B_-'.repeat(6);
// O link chega com o convite depois do `#`; a tela o lê uma vez por carga da página.
window.history.replaceState(null, '', `/convite#${TOKEN}`);

const { InMemoryStaffSession: Session } = await import('../../adapters/inMemoryStaffSession');
const { InMemoryStaffConsoleApi: Api } = await import('../../adapters/inMemoryStaffConsoleApi');
const { StaffAcceptInviteScreen } = await import('./StaffAcceptInviteScreen');

const renderInvite = () =>
  render(
    <I18nextProvider i18n={consoleI18n}>
      <StaffAcceptInviteScreen />
    </I18nextProvider>
  );

const submit = async (name: string) => {
  fireEvent.change(screen.getByLabelText('Seu nome na equipe'), { target: { value: name } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  });
};

describe('Convite (CV1)', () => {
  beforeAll(async () => {
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  beforeEach(() => {
    fakes.session = new Session();
    fakes.api = new Api();
  });

  it('tira o convite do endereço e do histórico ao abrir', () => {
    renderInvite();
    expect(window.location.hash).toBe('');
    expect(window.location.pathname).toBe('/convite');
  });

  it('aceita com o nome e entra na conta nova pelo token de entrada', async () => {
    const enter = vi.spyOn(fakes.session, 'signInWithInviteToken');
    renderInvite();
    await submit('  Lia S. ');
    expect(fakes.api.acceptedInvites).toEqual([{ token: TOKEN, displayName: 'Lia S.' }]);
    expect(enter).toHaveBeenCalledWith('custom-token');
  });

  it('nome fora do formato não vai ao servidor', async () => {
    renderInvite();
    await submit('1234');
    expect(
      await screen.findByText('Só letras, como "Lia S.", até 40 caracteres.')
    ).toBeInTheDocument();
    expect(fakes.api.acceptedInvites).toEqual([]);
  });

  it('convite que não vale mais mostra o motivo', async () => {
    fakes.api.failNext('acceptInvite', 'INVITE_INVALID');
    renderInvite();
    await submit('Lia S.');
    expect(
      await screen.findByText(
        'Este convite não vale mais. Peça um convite novo a quem convidou você.'
      )
    ).toBeInTheDocument();
  });
});
