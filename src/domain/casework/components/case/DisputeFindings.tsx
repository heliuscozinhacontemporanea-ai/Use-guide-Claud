import {
  CircleCheck,
  CircleX,
  FileCheck,
  type LucideIcon,
  MessageCircle,
  Scale,
  Undo2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  formatBusinessDateTime,
  formatBusinessDay,
} from '../../../../shared/utils/businessDateTime';
import { formatConsoleWhen } from '../../../../shared/utils/consoleTime';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import type { CaseDetail, DisputeDesk } from '../../types/casework';
import { serviceDateTime } from '../../utils/caseText';
import { disputeMoneyText, partnerDeadline, waitsPartner } from '../../utils/disputeText';

interface Finding {
  key: string;
  icon: LucideIcon;
  title: string;
  sub?: string;
  done?: boolean;
}

/** A prova que existe, o que falta e quem fica sem o valor, numa compra contestada no banco (D56). */
export function DisputeFindings({
  supportCase,
  dispute,
}: {
  supportCase: CaseDetail;
  dispute: DisputeDesk;
}) {
  const { t, i18n } = useTranslation();
  const rows = useFindings(supportCase, dispute);
  const defending = dispute.status === 'open';
  const title = t(defending ? 'casework.dispute.proof' : 'casework.page.found');
  return (
    <>
      <ConsoleSection title={title}>
        <ListCard label={title}>
          {rows.map(({ key, icon, title: text, sub, done }) => (
            <CardRow
              key={key}
              leading={<CardRowIcon icon={icon} done={done} />}
              title={text}
              sub={sub}
            />
          ))}
        </ListCard>
      </ConsoleSection>
      <ConsoleSection title={t(defending ? 'casework.dispute.ifLost' : 'casework.dispute.money')}>
        <div className="space-y-2 px-1 text-body text-ink-muted break-words">
          <p>{disputeMoneyText(dispute, t, i18n.language)}</p>
          {dispute.status === 'deciding' && waitsPartner(dispute) && (
            <p>
              {t('casework.dispute.partnerCan', { until: partnerDeadline(dispute, i18n.language) })}
            </p>
          )}
        </div>
      </ConsoleSection>
    </>
  );
}

function useFindings(supportCase: CaseDetail, dispute: DisputeDesk): Finding[] {
  const { t, i18n } = useTranslation();
  const { subject, staffNames } = supportCase;
  const { usedAt, terms, purchaseEmailSentAt, defense, accepted, bankDecision } = dispute;
  const text = (key: string, values: Record<string, string> = {}) =>
    t(`casework.dispute.${key}`, values);
  const amount = formatMoneyMinor(dispute.amountMinor, i18n.language);
  const when = (iso: string) => formatConsoleWhen(iso, t, i18n.language);
  const by = (uid: string, at: string) =>
    text('byWhen', { name: staffNames[uid] ?? t('casework.page.team'), when: when(at) });

  const rows: Finding[] = [];
  if (bankDecision?.result === 'lost') {
    rows.push({
      key: 'returned',
      icon: Undo2,
      title: text('returned', { amount }),
      sub: when(bankDecision.at),
    });
  }
  rows.push({
    key: 'reason',
    icon: Scale,
    title: text('disputed', { amount }),
    sub: t(`casework.dispute.reasons.${dispute.reason}`, {
      defaultValue: t('casework.dispute.reasons.unknown'),
    }),
  });
  if (usedAt) {
    rows.push({
      key: 'used',
      icon: CircleCheck,
      title: text('used'),
      sub: serviceDateTime(usedAt, subject, t, i18n.language),
      done: true,
    });
  } else {
    rows.push({
      key: 'used',
      icon: CircleX,
      title: text('notUsed'),
      sub: subject.startsAt
        ? text('scheduled', { date: serviceDateTime(subject.startsAt, subject, t, i18n.language) })
        : undefined,
    });
  }
  if (terms) {
    rows.push({
      key: 'terms',
      icon: CircleCheck,
      title: text('terms'),
      // A versão é o dia dela, sem hora: o meio-dia evita cair no dia anterior.
      sub: text('termsLine', {
        version: formatBusinessDay(`${terms.version}T15:00:00Z`, i18n.language),
        when: formatBusinessDateTime(terms.acceptedAt, i18n.language),
      }),
      done: true,
    });
  }
  if (purchaseEmailSentAt) {
    rows.push({
      key: 'email',
      icon: CircleCheck,
      title: text('emailSent'),
      sub: formatBusinessDateTime(purchaseEmailSentAt, i18n.language),
      done: true,
    });
  }
  rows.push(partnerRow());
  if (defense) {
    rows.push({
      key: 'defense',
      icon: FileCheck,
      title: text('defenseSent'),
      sub: by(defense.sentBy, defense.sentAt),
      done: true,
    });
  }
  if (accepted) {
    rows.push({
      key: 'accepted',
      icon: FileCheck,
      title: text('accepted'),
      sub: by(accepted.by, accepted.at),
    });
  }
  return rows;

  function partnerRow(): Finding {
    if (dispute.partnerRepliedAt) {
      return {
        key: 'partner',
        icon: MessageCircle,
        title: text('partnerReplied'),
        sub: when(dispute.partnerRepliedAt),
      };
    }
    if (dispute.status === 'closed') {
      return { key: 'partner', icon: CircleX, title: text('partnerNever') };
    }
    const until = partnerDeadline(dispute, i18n.language);
    return {
      key: 'partner',
      icon: CircleX,
      title: text('partnerSilent'),
      sub: waitsPartner(dispute)
        ? text('partnerUntil', {
            when: formatBusinessDay(dispute.partnerNotifiedAt, i18n.language),
            until,
          })
        : text('partnerLate', { until }),
    };
  }
}
