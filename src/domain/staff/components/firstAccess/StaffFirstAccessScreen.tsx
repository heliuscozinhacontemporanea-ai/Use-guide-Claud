import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PushStack } from '../../../../ui/layouts/stack/PushStack';
import { useLeaveConsole } from '../../hooks/useLeaveConsole';
import type { StaffAccount } from '../../types/staffSession';
import { firstAccessStep } from '../../utils/staffAccountStage';
import { StaffAuthenticatorStep } from './StaffAuthenticatorStep';
import { StaffConfirmEmailStep } from './StaffConfirmEmailStep';
import { StaffCreatePasswordStep } from './StaffCreatePasswordStep';

/**
 * Primeiro acesso em 3 passos (CV2, CV3, EN3): o passo vem da própria conta (senha, e-mail confirmado),
 * então voltar ao console depois continua de onde parou.
 */
export function StaffFirstAccessScreen({ account }: { account: StaffAccount }) {
  const { t } = useTranslation();
  const leave = useLeaveConsole();
  // Hora do último link enviado, para o "Reenviar" do passo 2 esperar 60 s.
  const [linkSentAt, setLinkSentAt] = useState<number | null>(null);
  const step = firstAccessStep(account);

  const render = () => {
    if (step === 1) {
      return (
        <StaffCreatePasswordStep
          workEmail={account.email}
          onLinkSent={() => setLinkSentAt(Date.now())}
        />
      );
    }
    if (step === 2) {
      return (
        <StaffConfirmEmailStep
          workEmail={account.email}
          linkSentAt={linkSentAt}
          onLinkSent={() => setLinkSentAt(Date.now())}
        />
      );
    }
    return <StaffAuthenticatorStep />;
  };

  return (
    <PushStack
      entries={[
        { key: 'firstAccess', title: t('firstAccess.title'), navBar: true, bare: true, render },
      ]}
      backLabel={t('settings.back')}
      onBack={() => void leave(account.hasPassword)}
    />
  );
}
