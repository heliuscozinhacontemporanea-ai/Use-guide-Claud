import { cleanup, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../shared/i18n/consoleI18n';
import type { InMemoryCaseworkApi } from '../adapters/inMemoryCaseworkApi';
import { platformPayoutCase, stuckPayoutCase } from '../adapters/inMemoryCaseworkFixtures';
import type { CaseDetail } from '../types/casework';
import type { StepUpSheetProps } from '../types/caseworkSession';

const fakes = vi.hoisted(() => ({ api: null as unknown as InMemoryCaseworkApi }));
vi.mock('../factory', () => ({ getCaseworkApi: () => fakes.api }));
const { InMemoryCaseworkApi: Api } = await import('../adapters/inMemoryCaseworkApi');
const { CasePage } = await import('./case/CasePage');

const session = {
  permissions: new Set(['case.read', 'case.claim', 'case.reply', 'refund.decide']),
  StepUpSheet: (_props: StepUpSheetProps) => null,
};

async function openCase(detail: CaseDetail) {
  fakes.api.detail = detail;
  render(
    <I18nextProvider i18n={consoleI18n}>
      <CasePage id="case-1" session={session} />
    </I18nextProvider>
  );
  await screen.findByText(/O caso termina sozinho quando o repasse sair\./);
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

describe('repasse recusado no console (D57)', () => {
  it('conta do parceiro: quanto, quantas vendas, desde quando, e que ele já foi avisado', async () => {
    await openCase(stuckPayoutCase());
    expect(screen.getByText(/^Conta do parceiro não pode receber R\$\s450,00$/)).toBeTruthy();
    expect(
      screen.getByText(
        /^São 2 vendas paradas, a primeira \(UG-7K4M-9XWR\) desde .+Ele foi avisado\.$/
      )
    ).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Conta de recebimento' })).toBeTruthy();
    expect(screen.getByText(/^Repasse de R\$\s450,00 parado$/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Devolver o valor/ })).toBeNull();
  });

  it('falta de saldo: diz o que fazer, e não há com quem falar', async () => {
    await openCase(platformPayoutCase('balance'));
    expect(screen.getByText(/^Falta saldo no Stripe para repassar R\$\s450,00$/)).toBeTruthy();
    expect(screen.getByText(/Coloque saldo na conta do Use Guide no Stripe\./)).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('outro motivo: mostra o código que o Stripe deu', async () => {
    await openCase(platformPayoutCase('other'));
    expect(screen.getByText(/Motivo do Stripe: transfers_not_allowed\./)).toBeTruthy();
  });
});
