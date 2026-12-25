import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../../shared/context/ThemeContext';
import { cn } from '../../../../shared/utils/cn';
import { BackButton } from '../../../../ui/components/BackButton';
import { ListError, ListLoading } from '../../../../ui/components/ListState';
import {
  type ConnectSection,
  StripeConnectAccountEmbed,
} from '../../adapters/ui/StripeConnectAccountEmbed';
import { createPaymentAccountSessionUseCase } from '../../application/usecases/createPaymentAccountSessionUseCase';
import type { PartnerPaymentAccount } from '../../types/payment';

const SECTIONS: ConnectSection[] = ['onboarding', 'balances', 'payouts', 'payments', 'account'];

/** Abre onde a pendência se resolve (D56): a conta bancária fica nos dados da conta; o resto, no cadastro. */
function firstSection(account: PartnerPaymentAccount['account']): ConnectSection {
  if (!account) return 'onboarding';
  const bank =
    account.refusedDepositMinor !== null || account.requirementsDueKind === 'bank_account';
  if (bank && account.detailsSubmitted) return 'account';
  return account.readyForSales && !account.requirementsDueKind ? 'balances' : 'onboarding';
}

/**
 * Cadastro e gestão no Stripe de uma conta (um CNPJ), com os componentes embutidos do Connect. Sem
 * `onBack`, está numa página da pilha (D33): o `<` fica na barra fixa.
 */
export function PaymentAccountWorkspace({
  entry,
  onBack,
  onOnboardingExit,
  onReload,
}: {
  entry: PartnerPaymentAccount;
  onBack?: () => void;
  onOnboardingExit: () => void;
  /**
   * Recarrega a página nesta conta: o script do Connect só tenta baixar uma vez por página, e outra tentativa
   * sem recarregar falharia na hora.
   */
  onReload: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { resolvedTheme } = useTheme();
  const [section, setSection] = useState<ConnectSection>(() => firstSection(entry.account));
  const [failed, setFailed] = useState(false);
  const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';
  // Antes de a conta ficar pronta, só o cadastro faz sentido: saldos e repasses ainda não existem. Com o
  // cadastro enviado, quem tem a conta bancária recusada precisa das outras seções mesmo sem vender.
  const sections = SECTIONS.filter(
    (key) =>
      entry.account?.readyForSales || key === 'onboarding' || key === firstSection(entry.account)
  );

  const openSession = async () => {
    try {
      return (await createPaymentAccountSessionUseCase(entry.accountKey)).clientSecret;
    } catch (error) {
      setFailed(true);
      throw error;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {onBack && <BackButton label={t('paymentAccounts.actions.back')} onClick={onBack} />}
        <p className="px-1 text-control font-semibold text-ink font-mono break-all">
          {entry.maskedDocument}
        </p>
      </div>

      {sections.length > 1 && (
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={t('paymentAccounts.tabs.label')}
        >
          {sections.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={section === key}
              onClick={() => setSection(key)}
              className={cn(
                'press min-h-11 px-4 rounded-full text-control font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-teal-400/50',
                section === key ? 'bg-ink text-app' : 'bg-surface border border-line text-ink'
              )}
            >
              {t(`paymentAccounts.tabs.${key}`)}
            </button>
          ))}
        </div>
      )}

      {failed ? (
        <ListError
          message={t('paymentAccounts.errors.PAYMENT_ACCOUNT_UNAVAILABLE')}
          onRetry={onReload}
        />
      ) : publishableKey ? (
        <div className="min-h-[320px] rounded-card bg-surface p-4 border border-line">
          <StripeConnectAccountEmbed
            publishableKey={publishableKey}
            accountKey={entry.accountKey}
            fetchClientSecret={openSession}
            loading={<ListLoading label={t('paymentAccounts.loading')} />}
            onLoadFailed={() => setFailed(true)}
            section={section}
            theme={resolvedTheme}
            locale={i18n.language}
            onOnboardingExit={onOnboardingExit}
          />
        </div>
      ) : (
        <p
          role="alert"
          className="p-3 rounded-control bg-warn-soft border border-warn-line text-meta text-warn"
        >
          {t('paymentAccounts.missingKey')}
        </p>
      )}
    </div>
  );
}
