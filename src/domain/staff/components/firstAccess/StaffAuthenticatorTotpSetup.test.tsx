import { act, fireEvent, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../shared/i18n/consoleI18n';
import { TOUCH_MEDIA_QUERY } from '../../../../ui/hooks/useMediaQuery';

const toasts = vi.hoisted(() => ({ success: [] as string[], error: [] as string[] }));
vi.mock('sonner', () => ({
  toast: {
    success: (text: string) => toasts.success.push(text),
    error: (text: string) => toasts.error.push(text),
  },
}));

const { StaffAuthenticatorTotpSetup } = await import('./StaffAuthenticatorTotpSetup');

const KEY = 'JBSWY3DPEHPK3PXPKRUGS4ZANFZSAYJA';
const URL = `otpauth://totp/Use%20Guide%20Equipe:lia?secret=${KEY}`;

function useTouch(touch: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: touch && query === TOUCH_MEDIA_QUERY,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

function useClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
}

function renderSetup() {
  render(
    <I18nextProvider i18n={consoleI18n}>
      <StaffAuthenticatorTotpSetup qrCodeUrl={URL} secretKey={KEY} />
    </I18nextProvider>
  );
}

describe('EN3: QR, chave e app autenticador', () => {
  beforeAll(async () => {
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  beforeEach(() => {
    toasts.success.length = 0;
    toasts.error.length = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('computador: QR aberto, sem o botão de abrir no app e sem mostrar/esconder', () => {
    useTouch(false);
    renderSetup();
    expect(screen.getByRole('img', { name: 'Código QR para o app autenticador' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Abrir no app autenticador' })).toBeNull();
    expect(screen.queryByRole('button', { name: /QR Code/ })).toBeNull();
    expect(screen.getByRole('group', { name: 'Ou digite a chave no app' })).toHaveTextContent(
      'JBSW Y3DP EHPK 3PXP KRUG S4ZA NFZS AYJA'
    );
    expect(
      screen.getByText(
        (_, node) =>
          node?.textContent === 'Se o app perguntar o tipo de chave, escolha Baseada no horário.'
      )
    ).toBeInTheDocument();
  });

  it('celular: abre o endereço do app e guarda o QR para outro aparelho', async () => {
    useTouch(true);
    renderSetup();
    expect(screen.getByRole('link', { name: 'Abrir no app autenticador' })).toHaveAttribute(
      'href',
      URL
    );
    expect(screen.queryByRole('img', { name: 'Código QR para o app autenticador' })).toBeNull();
    const show = screen.getByRole('button', { name: 'Mostrar QR Code para outro aparelho' });
    expect(show).toHaveAttribute('aria-expanded', 'false');
    await act(async () => {
      fireEvent.click(show);
    });
    const hide = screen.getByRole('button', { name: 'Esconder QR Code' });
    expect(hide).toHaveAttribute('aria-expanded', 'true');
    const qr = screen.getByRole('img', { name: 'Código QR para o app autenticador' });
    expect(qr.parentElement?.parentElement?.id).toBe(hide.getAttribute('aria-controls'));
    await act(async () => {
      fireEvent.click(hide);
    });
    expect(screen.queryByRole('img', { name: 'Código QR para o app autenticador' })).toBeNull();
  });

  it('copiar leva a chave sem espaços e avisa', async () => {
    useTouch(false);
    const writeText = vi.fn(async () => undefined);
    useClipboard(writeText);
    renderSetup();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copiar a chave' }));
    });
    expect(writeText).toHaveBeenCalledWith(KEY);
    expect(toasts.success).toEqual(['Chave copiada']);
  });

  it('sem permissão para copiar: diz como copiar à mão', async () => {
    useTouch(false);
    useClipboard(async () => {
      throw new Error('denied');
    });
    renderSetup();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copiar a chave' }));
    });
    expect(toasts.error).toEqual(['Não deu para copiar. Toque na chave para selecionar e copie.']);
  });
});
