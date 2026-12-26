import {
  Ban,
  CircleCheck,
  CircleHelp,
  CopyX,
  KeyRound,
  type LucideIcon,
  Scale,
  Wallet,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatConsoleWhen } from '../../../../shared/utils/consoleTime';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import type { RefundRecoveryDesk } from '../../types/casework';
import { payeeContext } from '../../utils/caseText';
import { pixKeyText } from '../../utils/recoveryText';

interface Finding {
  key: string;
  icon: LucideIcon;
  title: string;
  sub?: string;
  tone?: 'done' | 'warn';
}

/** Passos em que o servidor confere no Stripe antes de alguém decidir. */
const CHECKED: ReadonlySet<RefundRecoveryDesk['status']> = new Set([
  'retry',
  'awaiting_key',
  'key_received',
  'approval_pending',
  'approved',
]);

/** "O que o sistema encontrou" no dinheiro que sai por Pix: o motivo, o dinheiro, a chave e o que impede (D56). */
export function RecoveryFindings({
  recovery,
  mine,
}: {
  recovery: RefundRecoveryDesk;
  mine: boolean;
}) {
  const { t } = useTranslation();
  const rows = useFindings(recovery, mine);
  const title = t('casework.page.found');
  return (
    <ConsoleSection title={title}>
      <ListCard label={title}>
        {rows.map(({ key, icon, title: text, sub, tone }) => (
          <CardRow
            key={key}
            leading={<CardRowIcon icon={icon} done={tone === 'done'} warn={tone === 'warn'} />}
            title={text}
            sub={sub}
          />
        ))}
      </ListCard>
    </ConsoleSection>
  );
}

function useFindings(recovery: RefundRecoveryDesk, mine: boolean): Finding[] {
  const { t, i18n } = useTranslation();
  const { cause, checks, pixKey, payment } = recovery;
  const payee = payeeContext(recovery.recipient === 'partner');
  const text = (key: string) => t(`casework.recovery.${key}`, payee);
  const line = (...parts: string[]) => parts.filter(Boolean).join(t('common.listSeparator'));
  const when = (iso: string) => formatConsoleWhen(iso, t, i18n.language);
  const amount = formatMoneyMinor(recovery.amountMinor, i18n.language);
  const failure = t(`casework.recovery.failures.${recovery.failureReason}`, { defaultValue: '' });

  const rows: Finding[] = [
    {
      key: 'refused',
      icon: Ban,
      title: text(`found.${cause}`),
      sub: line(failure, when(recovery.failedAt)),
    },
  ];
  if (checks?.returnedToBalance) {
    rows.push({
      key: 'money',
      icon: Wallet,
      title: text(cause === 'bank' ? 'moneyBack' : 'moneyKept'),
      sub: amount,
    });
  } else if (checks) {
    rows.push({
      key: 'money',
      icon: Wallet,
      title: text('moneyMissing'),
      sub: text('moneyMissingHint'),
      tone: 'warn',
    });
  } else if (mine && CHECKED.has(recovery.status)) {
    rows.push({
      key: 'money',
      icon: CircleHelp,
      title: text('unchecked'),
      sub: text('uncheckedHint'),
      tone: 'warn',
    });
  }
  if (pixKey) {
    rows.push({
      key: 'key',
      icon: KeyRound,
      title: text('keyReceived'),
      sub: line(pixKeyText(pixKey, t), when(pixKey.receivedAt)),
    });
  } else if (recovery.status === 'awaiting_key') {
    rows.push({
      key: 'key',
      icon: KeyRound,
      title: text('keyAwaited'),
      sub: text('keyAwaitedHint'),
    });
  }
  if (checks && !checks.notDisputed) {
    rows.push({
      key: 'dispute',
      icon: Scale,
      title: text('disputed'),
      sub: text('disputedHint'),
      tone: 'warn',
    });
  }
  if (checks && !checks.noOtherRefund) {
    rows.push({
      key: 'other',
      icon: CopyX,
      title: text('otherRefund'),
      sub: text('otherRefundHint'),
      tone: 'warn',
    });
  }
  if (payment) {
    rows.push({
      key: 'paid',
      icon: CircleCheck,
      title: t('casework.events.pix_paid', { amount }),
      sub: line(payment.transactionCode, when(payment.paidAt)),
      tone: 'done',
    });
  }
  return rows;
}
