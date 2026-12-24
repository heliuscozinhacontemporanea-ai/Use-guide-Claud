import {
  ConnectAccountManagement,
  ConnectAccountOnboarding,
  ConnectBalances,
  ConnectComponentsProvider,
  ConnectPayments,
  ConnectPayouts,
} from '@stripe/react-connect-js';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { type ConnectTheme, createStripeConnectInstance } from '../stripeConnectAdapter';

export type ConnectSection = 'onboarding' | 'balances' | 'payouts' | 'payments' | 'account';

/** Com sinal fraco o script do Connect pode nem responder: sem este limite, a tela ficaria em branco. */
const LOAD_LIMIT_MS = 20_000;

/** UI adapter (AGENTS.md §3.3): componentes embutidos do Stripe Connect de uma conta, com props neutras. */
export function StripeConnectAccountEmbed(props: {
  publishableKey: string;
  /** Muda quando a conta muda: a instância do Connect é de uma conta só. */
  accountKey: string;
  fetchClientSecret: () => Promise<string>;
  section: ConnectSection;
  theme: ConnectTheme;
  locale: string;
  onOnboardingExit: () => void;
  /** O que aparece até o Stripe desenhar a primeira tela. */
  loading: ReactNode;
  onLoadFailed: () => void;
}) {
  const { publishableKey, accountKey, fetchClientSecret, section, theme, locale } = props;
  // biome-ignore lint/correctness/useExhaustiveDependencies: accountKey troca a conta da sessão; fetchClientSecret muda a cada render.
  const instance = useMemo(
    () => createStripeConnectInstance({ publishableKey, fetchClientSecret, theme, locale }),
    [publishableKey, accountKey, theme, locale]
  );
  const [shown, setShown] = useState<ConnectSection | null>(null);
  const failed = useRef(props.onLoadFailed);
  failed.current = props.onLoadFailed;
  const waiting = shown !== section;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => failed.current(), LOAD_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [waiting]);
  const events = {
    onLoaderStart: () => setShown(section),
    onLoadError: () => failed.current(),
  };
  return (
    <ConnectComponentsProvider connectInstance={instance}>
      {waiting && props.loading}
      {section === 'onboarding' && (
        <ConnectAccountOnboarding {...events} onExit={props.onOnboardingExit} />
      )}
      {section === 'balances' && <ConnectBalances {...events} />}
      {section === 'payouts' && <ConnectPayouts {...events} />}
      {section === 'payments' && <ConnectPayments {...events} />}
      {section === 'account' && <ConnectAccountManagement {...events} />}
    </ConnectComponentsProvider>
  );
}
