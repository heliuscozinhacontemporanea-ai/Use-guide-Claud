import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../shared/i18n/consoleI18n';
import type { InMemoryCaseworkApi } from '../adapters/inMemoryCaseworkApi';
import { caseSummary, depositCase } from '../adapters/inMemoryCaseworkFixtures';
import type { StepUpSheetProps } from '../types/caseworkSession';
import { CaseList } from './cases/CaseList';
import { CaseTable } from './cases/CaseTable';

const fakes = vi.hoisted(() => ({ api: null as unknown as InMemoryCaseworkApi }));
vi.mock('../factory', () => ({ getCaseworkApi: () => fakes.api }));
const { InMemoryCaseworkApi: Api } = await import('../adapters/inMemoryCaseworkApi');
const { CasePage } = await import('./case/CasePage');

function show(node: React.ReactNode) {
  render(<I18nextProvider i18n={consoleI18n}>{node}</I18nextProvider>);
}

beforeAll(async () => {
  await consoleI18nReady;
  await consoleI18n.changeLanguage('pt-BR');
});
beforeEach(() => {
  fakes.api = new Api();
  vi.useFakeTimers({ now: new Date('2026-12-10T12:00:00.000Z'), toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('depósito recusado no console (D56)', () => {
  const session = {
    permissions: new Set(['case.read', 'case.claim', 'case.reply', 'refund.decide']),
    StepUpSheet: (_props: StepUpSheetProps) => null,
  };

  it('mostra o valor, a conta de recebimento sem número e o motivo do banco', async () => {
    fakes.api.detail = depositCase();
    show(<CasePage id="case-1" session={session} />);
    expect(await screen.findByText(/O banco do parceiro recusou R\$\s1\.240,00/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Conta de recebimento' })).toBeTruthy();
    expect(screen.getByText(/O caso termina sozinho/)).toBeTruthy();
    // Não há ficha de compra para abrir.
    expect(screen.queryByRole('button', { name: /Duna Eventos Ltda\./ })).toBeNull();
    expect(screen.getByText('Conta bancária encerrada')).toBeTruthy();
    expect(screen.getByText('Caso aberto')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Devolver o valor/ })).toBeNull();
    expect(screen.queryByText(/comprador/)).toBeNull();
  });

  it('na fila, sem separador sobrando no lugar do número', () => {
    const { subject, topic } = depositCase();
    const item = caseSummary({ topic, subject, state: 'queued' });
    show(<CaseTable cases={[item]} />);
    expect(screen.getByText('Duna Eventos Ltda.')).toBeTruthy();
    cleanup();
    show(<CaseList cases={[item]} label="Na fila" />);
    fireEvent.focus(screen.getByRole('button', { name: /Depósito recusado/ }));
    expect(screen.getByText(`${item.code} · Duna Eventos Ltda.`)).toBeTruthy();
  });
});
