import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { PartnerPaymentAccount } from '../../types/payment';

const m = vi.hoisted(() => ({
  accounts: vi.fn(),
  terms: { accepted: true },
  setTerms: vi.fn(),
  session: vi.fn(),
}));
vi.mock('./usePaymentAccounts', () => ({
  usePaymentAccounts: () => ({
    accounts: m.accounts(),
    terms: m.terms,
    setTerms: m.setTerms,
    error: null,
    loading: false,
    reload: vi.fn(),
  }),
}));
vi.mock('../../adapters/ui/StripeConnectAccountEmbed', () => ({
  StripeConnectAccountEmbed: (props: {
    section: string;
    fetchClientSecret: () => Promise<string>;
    onLoadFailed: () => void;
  }) => (
    <>
      <p>{`embed:${props.section}`}</p>
      <button type="button" onClick={() => void props.fetchClientSecret().catch(() => {})}>
        sessao
      </button>
      <button type="button" onClick={props.onLoadFailed}>
        caiu
      </button>
    </>
  ),
}));
vi.mock('../../application/usecases/createPaymentAccountSessionUseCase', () => ({
  createPaymentAccountSessionUseCase: () => m.session(),
}));
vi.mock('../../../../shared/context/ThemeContext', () => ({
  useTheme: () => ({ resolvedTheme: 'dark' }),
}));

import { PaymentAccountWorkspace } from '../accounts/PaymentAccountWorkspace';
import { PartnerPaymentAccountPage } from './PartnerPaymentAccountPage';
import { PartnerPaymentAccountsPage } from './PartnerPaymentAccountsPage';

const READY: NonNullable<PartnerPaymentAccount['account']> = {
  status: 'enabled',
  chargesEnabled: true,
  payoutsEnabled: true,
  detailsSubmitted: true,
  requirementsDueCount: 0,
  requirementsDueKind: null,
  requirementsSendBy: null,
  refusedDepositMinor: null,
  legalName: 'Duna Eventos Ltda.',
  readyForSales: true,
};
const entry = (
  account: Partial<typeof READY> | null,
  accountKey = 'k1'
): PartnerPaymentAccount => ({
  accountKey,
  maskedDocument: '**.***.***/0001-81',
  itemIds: ['buggy'],
  account: account && { ...READY, ...account },
});

function list(...entries: PartnerPaymentAccount[]) {
  m.accounts.mockReturnValue(entries);
  const onOpenAccount = vi.fn();
  render(
    <PartnerPaymentAccountsPage nameFor={() => 'Buggy do Preá'} onOpenAccount={onOpenAccount} />
  );
  return onOpenAccount;
}

describe('contas de recebimento do painel (D56)', () => {
  beforeEach(async () => {
    vi.stubEnv('VITE_STRIPE_PUBLISHABLE_KEY', 'pk_test');
    await i18n.changeLanguage('pt-BR');
  });

  it('o documento e os itens aparecem juntos, sem chave de texto solta', () => {
    list(entry({}));
    expect(screen.getByText('**.***.***/0001-81 · 1 item')).toBeInTheDocument();
  });

  it('a razão social é o nome da conta; sem ela, o do estabelecimento', () => {
    const onOpenAccount = list(entry({}), entry({ legalName: null }, 'k2'));
    fireEvent.click(
      screen.getByRole('button', { name: /Duna Eventos Ltda\..*Pronta para receber/ })
    );
    expect(onOpenAccount).toHaveBeenCalledWith({ key: 'k1', title: 'Duna Eventos Ltda.' });
    expect(screen.getByRole('button', { name: /Buggy do Preá/ })).toBeInTheDocument();
  });

  it('o que pede ação vem antes de "Pronta para receber"', () => {
    list(
      entry({ requirementsDueCount: 1, requirementsDueKind: 'person_document' }),
      entry({ requirementsDueCount: 2, requirementsDueKind: 'company_document' }, 'k2'),
      entry({ requirementsDueCount: 1, requirementsDueKind: 'bank_account' }, 'k3'),
      entry({ refusedDepositMinor: 124000 }, 'k4'),
      entry({ readyForSales: false, status: 'pending', requirementsDueCount: 3 }, 'k5')
    );
    for (const text of [
      'Falta 1 documento',
      'Faltam 2 documentos',
      'Falta a conta bancária',
      'Depósito recusado pelo banco',
      '3 pendências no Stripe',
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(screen.queryByText('Pronta para receber')).toBeNull();
  });

  it.each([
    [{}, 'balances'],
    [{ requirementsDueKind: 'person_document' as const }, 'onboarding'],
    [{ requirementsDueKind: 'bank_account' as const }, 'account'],
    [{ refusedDepositMinor: 124000 }, 'account'],
    [{ readyForSales: false, detailsSubmitted: false }, 'onboarding'],
  ])('a página abre onde a pendência se resolve: %j em %s', (account, section) => {
    render(
      <PaymentAccountWorkspace
        entry={entry(account)}
        onOnboardingExit={vi.fn()}
        onReload={vi.fn()}
      />
    );
    expect(screen.getByText(`embed:${section}`)).toBeInTheDocument();
  });

  it('o aviso abre a conta direto: os termos novos são aceitos ali, antes do Stripe (D15)', () => {
    m.accounts.mockReturnValue([entry({})]);
    m.terms.accepted = false;
    const { rerender } = render(<PartnerPaymentAccountPage accountKey="k1" onReload={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Aceitar termos' })).toBeInTheDocument();
    expect(screen.queryByText(/^embed:/)).toBeNull();
    m.terms.accepted = true;
    rerender(<PartnerPaymentAccountPage accountKey="k1" onReload={vi.fn()} />);
    expect(screen.getByText('embed:balances')).toBeInTheDocument();
  });

  it.each(['sessao', 'caiu'])('Stripe não abre (%s): aviso com nova tentativa', async (how) => {
    m.accounts.mockReturnValue([entry({})]);
    m.session.mockRejectedValue(new Error('HTTP_503'));
    const onReload = vi.fn();
    render(<PartnerPaymentAccountPage accountKey="k1" onReload={onReload} />);
    fireEvent.click(screen.getByRole('button', { name: how }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Stripe|conta/);
    expect(screen.queryByText(/^embed:/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onReload).toHaveBeenCalledOnce();
  });
});
