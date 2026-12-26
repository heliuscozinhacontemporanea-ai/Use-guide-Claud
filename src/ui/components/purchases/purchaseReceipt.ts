import type { TFunction } from 'i18next';
import { formatBusinessDateTime } from '../../../shared/utils/businessDateTime';
import type { BuyerRefund } from '../../../shared/utils/cancellationPolicy';
import { formatMoneyDeduction, formatMoneyMinor } from '../../../shared/utils/money';
import type { ConfirmDialogData } from '../ConfirmDialog';
import type { ReceiptLine } from './PurchaseReceiptSheet';

interface PaidPurchase {
  subtotalMinor: number;
  discountMinor: number;
  serviceFeeMinor: number;
  paymentFeeMinor: number;
  totalMinor: number;
}

/** Recibo de um ingresso ou de uma reserva: preço, desconto, as duas taxas e o total (D57). */
export function purchaseReceiptLines(
  t: TFunction,
  language: string,
  itemsLabel: string,
  purchase: PaidPurchase
): ReceiptLine[] {
  const money = (minor: number) => formatMoneyMinor(minor, language);
  const lines: ReceiptLine[] = [{ label: itemsLabel, value: money(purchase.subtotalMinor) }];
  if (purchase.discountMinor > 0) {
    lines.push({
      label: t('purchases.receipt.discount'),
      value: formatMoneyDeduction(purchase.discountMinor, language),
      emphasis: 'credit',
    });
  }
  if (purchase.serviceFeeMinor > 0) {
    lines.push({
      label: t('purchases.receipt.serviceFee'),
      value: money(purchase.serviceFeeMinor),
    });
  }
  if (purchase.paymentFeeMinor > 0) {
    lines.push({
      label: t('purchases.receipt.transactionFee'),
      value: money(purchase.paymentFeeMinor),
    });
  }
  lines.push({
    label: t('purchases.receipt.total'),
    value: money(purchase.totalMinor),
    emphasis: 'total',
  });
  return lines;
}

/** Pergunta antes de cancelar: quanto volta, por quê e até quando. `null` quando nada volta. */
export function cancelPurchaseQuestion(
  t: TFunction,
  language: string,
  {
    refund,
    policyTitle,
    feesMinor,
  }: { refund: BuyerRefund; policyTitle: string; feesMinor: number }
): Omit<ConfirmDialogData, 'onCancel' | 'onConfirm'> | null {
  if (refund.reason === 'none' || !refund.until) return null;
  const date = formatBusinessDateTime(refund.until, language);
  const feesReturn = refund.feesRefundMinor > 0;
  const message =
    refund.reason === 'policy'
      ? t(
          feesMinor > 0 && !feesReturn
            ? 'purchases.confirm.policyKeepsFee'
            : 'purchases.confirm.policy',
          { policy: policyTitle, percent: refund.percent, date }
        )
      : t(`purchases.confirm.${refund.reason}${feesReturn ? 'WithFee' : ''}`, { date });
  return {
    title: t('purchases.confirm.title'),
    highlight: {
      label: t('purchases.confirm.refundLabel'),
      value: formatMoneyMinor(refund.refundMinor + refund.feesRefundMinor, language),
    },
    message,
    note: t('purchases.confirm.note'),
    confirmLabel: t('purchases.confirm.confirm'),
    cancelLabel: t('purchases.confirm.keep'),
  };
}
