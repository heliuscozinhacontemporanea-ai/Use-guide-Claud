import type { Translate } from '../../../shared/i18n/translate';
import { formatBusinessDateTime } from '../../../shared/utils/businessDateTime';
import type { StatusTone } from '../../../ui/components/StatusText';
import type { TimelineItem } from '../../../ui/components/Timeline';
import type { MyRefundRecovery } from '../types/refundRecovery';

/** Quem vendeu lê a mesma história com outras palavras: chaves com o sufixo `_partner` (i18next `context`). */
export function recipientContext({ sourceKind }: MyRefundRecovery): { context?: 'partner' } {
  return sourceKind === 'partner_share' ? { context: 'partner' } : {};
}

/** Qual aviso a compra mostra. `retrying`: a equipe mandou de novo ao banco; `delayed`: a demora é nossa. */
export type RefundRecoveryCard =
  | 'needs_key'
  | 'key_again'
  | 'pix_on_way'
  | 'retrying'
  | 'delayed'
  | 'paid_by_pix'
  | 'refunded'
  | 'settled_by_dispute';

export function refundRecoveryCard(recovery: MyRefundRecovery): RefundRecoveryCard {
  if (recovery.status === 'needs_key') return recovery.keyRefusedAt ? 'key_again' : 'needs_key';
  if (recovery.status !== 'in_progress') return recovery.status;
  if (recovery.pixKey) return 'pix_on_way';
  return recovery.refusedByBank ? 'retrying' : 'delayed';
}

const ROW_TONE = {
  needs_key: 'warn',
  in_progress: 'info',
  paid_by_pix: 'muted',
} as const satisfies Partial<Record<MyRefundRecovery['status'], StatusTone>>;

/** O status da linha em Compras, ou `null` quando o da própria compra já diz tudo. */
export function refundRowStatus(
  recovery: MyRefundRecovery,
  t: Translate
): { tone: StatusTone; text: string } | null {
  const { status } = recovery;
  if (status === 'refunded' || status === 'settled_by_dispute') return null;
  return { tone: ROW_TONE[status], text: t(`refundRecovery.row.${status}`) };
}

/** Do pedido do reembolso até o dinheiro chegar, em ordem (telas r1 e r3). */
export function refundTimeline(
  recovery: MyRefundRecovery,
  t: Translate,
  locale: string
): TimelineItem[] {
  const { sourceKind, refusedByBank, pixKey, payment, status, finishedAt } = recovery;
  // Na parte de quem vendeu não houve tentativa no banco: o Pix é o começo.
  const failed = sourceKind === 'partner_share' ? null : recovery.refusedAt;
  const steps: { id: string; at: string | null | undefined; detail?: string }[] = [
    { id: `source_${sourceKind}`, at: recovery.requestedAt },
    { id: 'sent', at: refusedByBank ? recovery.requestedAt : null },
    { id: refusedByBank ? 'refused' : 'stuck', at: failed },
    { id: 'keyAgain', at: recovery.keyRefusedAt },
    { id: 'keyReceived', at: pixKey?.receivedAt },
    {
      id: 'pixSent',
      at: payment?.paidAt,
      detail: payment
        ? t('refundRecovery.timeline.code', { code: payment.transactionCode })
        : undefined,
    },
    { id: 'accepted', at: status === 'refunded' ? finishedAt : null },
    { id: 'settled', at: status === 'settled_by_dispute' ? finishedAt : null },
  ];
  return steps
    .filter((step): step is typeof step & { at: string } => Boolean(step.at))
    .sort((a, b) => a.at.localeCompare(b.at))
    .map(({ id, at, detail }) => ({
      id,
      title: t(`refundRecovery.timeline.${id}`),
      meta: formatBusinessDateTime(at, locale),
      detail,
    }));
}

const KNOWN_ERRORS = [
  'PIX_KEY_INVALID',
  'RECOVERY_NOT_FOUND',
  'RECOVERY_WRONG_STEP',
  'RATE_LIMITED',
];

/** Erros chegam pelo `code` da API (AGENTS.md §12.5). */
export function refundPixKeyErrorKey(error: unknown): string {
  const code = error instanceof Error ? error.message : '';
  return `refundRecovery.errors.${KNOWN_ERRORS.includes(code) ? code : 'UNAVAILABLE'}`;
}
