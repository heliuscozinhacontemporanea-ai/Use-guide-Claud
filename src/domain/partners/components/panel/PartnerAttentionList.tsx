import {
  BadgeX,
  CalendarClock,
  FileCheck,
  Landmark,
  type LucideIcon,
  MessageSquareWarning,
  ReceiptText,
  ScrollText,
  UserRoundX,
  Zap,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDate, formatBusinessDay } from '../../../../shared/utils/businessDateTime';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import { ListEmpty } from '../../../../ui/components/ListState';
import { StatusText } from '../../../../ui/components/StatusText';
import { usePanelTimeZone } from '../../hooks/panelTimeZone';
import type { PartnerAttentionItem, PartnerAttentionKind } from '../../types/partnerHome';
import type { PartnerPanelTab } from './partnerPanelTabs';

/** Pendências cuja linha de baixo diz o que acontece: o prazo, quando há, já está no título. */
const EXPLAINED: ReadonlySet<PartnerAttentionKind> = new Set([
  'account_due',
  'deposit_refused',
  'payout_pix_key',
]);

/** Onde cada pendência se resolve. As da conta de recebimento abrem a conta, e a do Pix, a venda. */
export const ATTENTION_TAB: Record<PartnerAttentionKind, PartnerPanelTab> = {
  provider_absence: 'agenda',
  sale_claim: 'earnings',
  payout_pix_key: 'earnings',
  debt: 'earnings',
  payment_account: 'earnings',
  account_due: 'earnings',
  deposit_refused: 'earnings',
  verification_rejected: 'catalog',
  plan_expiring: 'catalog',
  partner_terms: 'earnings',
};

const ICON: Record<PartnerAttentionKind, LucideIcon> = {
  provider_absence: UserRoundX,
  sale_claim: MessageSquareWarning,
  payout_pix_key: Zap,
  debt: ReceiptText,
  payment_account: Landmark,
  account_due: FileCheck,
  deposit_refused: Landmark,
  verification_rejected: BadgeX,
  plan_expiring: CalendarClock,
  partner_terms: ScrollText,
};

function useAttentionText() {
  const { t, i18n } = useTranslation();
  const { timeZone } = usePanelTimeZone();
  return (item: PartnerAttentionItem) => {
    const { deadline, dueKind, kind } = item;
    const hour = { hour: '2-digit', minute: '2-digit' } as const;
    const values = {
      time: deadline ? formatBusinessDate(deadline, i18n.language, hour, timeZone) : '',
      // O prazo da conta de recebimento é da plataforma, como no aviso; os outros são do estabelecimento.
      date: deadline
        ? formatBusinessDay(deadline, i18n.language, kind === 'account_due' ? undefined : timeZone)
        : '',
      amount: formatMoneyMinor(item.amountMinor ?? 0, i18n.language),
    };
    const base = `partnerPanel.attention.${kind}`;
    return {
      title: t(dueKind && dueKind !== 'details' ? `${base}.${dueKind}` : `${base}.title`, values),
      detail: t(`${base}.detail`, values),
    };
  };
}

/** "Resolva agora" (D27): sempre de todos os estabelecimentos, com prazo primeiro. */
export function PartnerAttentionList({
  items,
  onOpen,
  firstSteps,
}: {
  items: PartnerAttentionItem[];
  onOpen: (item: PartnerAttentionItem) => void;
  /** Primeiros passos (painel por segmento), abaixo dos itens com prazo. */
  firstSteps?: ReactNode;
}) {
  const { t } = useTranslation();
  const textOf = useAttentionText();
  return (
    <section aria-labelledby="partner-attention-title" data-tour="attention">
      <h2
        id="partner-attention-title"
        className="px-1 mb-2 text-heading font-display font-bold text-ink"
      >
        {t('partnerPanel.home.attentionTitle')}
      </h2>
      {items.length === 0 ? (
        !firstSteps && <ListEmpty message={t('partnerPanel.home.attentionEmpty')} />
      ) : (
        <ListCard label={t('partnerPanel.home.attentionTitle')}>
          {items.map((item) => {
            const { title, detail } = textOf(item);
            return (
              <CardRow
                key={`${item.kind}-${item.refId}`}
                leading={<CardRowIcon icon={ICON[item.kind]} />}
                title={title}
                sub={
                  <>
                    {item.title && <span className="block">{item.title}</span>}
                    {EXPLAINED.has(item.kind) ? (
                      <span className="block">{detail}</span>
                    ) : (
                      <span className="mt-1 block">
                        <StatusText tone="warn">{detail}</StatusText>
                      </span>
                    )}
                  </>
                }
                onClick={() => onOpen(item)}
              />
            );
          })}
        </ListCard>
      )}
      {firstSteps && <div className={items.length > 0 ? 'mt-3' : undefined}>{firstSteps}</div>}
    </section>
  );
}
