import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDateTime } from '../../../shared/utils/businessDateTime';
import { cn } from '../../../shared/utils/cn';
import { BUTTON_PRIMARY } from '../../styles/controls';
import { Dialog } from '../Dialog';
import { PurchaseNumber } from './PurchaseNumber';

export interface ReceiptLine {
  label: string;
  value: string;
  /** `total` abre a parte de baixo do recibo; `strong` só destaca (ex.: valor final). */
  emphasis?: 'total' | 'strong' | 'credit';
}

interface PurchaseReceiptSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  code: string;
  purchasedAt: string;
  /** Local e data do serviço, já traduzidos. */
  serviceLine: string;
  /** O que impede ou muda esta compra (ex.: reembolso recusado), antes do recibo. */
  alert?: ReactNode;
  lines: ReceiptLine[];
  /** O que volta em cada prazo (`CancellationCard`), enquanto dá para cancelar. */
  cancellation?: ReactNode;
  /** A política da compra, quando já não dá para cancelar. */
  policy?: string;
  primaryAction?: { label: string; onClick: () => void };
  /** O que foi comprado, item por item (ex.: os ingressos). */
  items?: ReactNode;
  /** Cancelar, relatar ou o aviso de prazo encerrado; montado pelo domínio. */
  footer?: ReactNode;
  /** "Pedir ajuda" e os atendimentos da compra (D54), no fim da tela. */
  help?: ReactNode;
}

/**
 * Detalhe de uma compra (D17, D54): o nome, o número sozinho na linha e a data da compra embaixo; depois
 * o recibo, os itens e o que volta se a pessoa cancelar.
 */
export function PurchaseReceiptSheet({
  open,
  onClose,
  title,
  code,
  purchasedAt,
  serviceLine,
  alert,
  lines,
  cancellation,
  policy,
  primaryAction,
  items,
  footer,
  help,
}: PurchaseReceiptSheetProps) {
  const { t, i18n } = useTranslation();
  return (
    <Dialog
      size="full"
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={t('purchases.receipt.title')}
    >
      <div className="flex flex-1 flex-col gap-4">
        <header className="space-y-1">
          <h3 className="font-display text-heading font-bold text-ink break-words">{title}</h3>
          <PurchaseNumber number={code} />
          <p className="text-control text-ink-muted">
            {t('purchases.receipt.boughtAt', {
              date: formatBusinessDateTime(purchasedAt, i18n.language),
            })}
          </p>
          {serviceLine && <p className="text-control text-ink-muted">{serviceLine}</p>}
        </header>
        {alert}
        {lines.length > 0 && (
          <dl className="p-4 rounded-card bg-sheet-card border border-sheet-card-line space-y-2">
            {lines.map((line, index) => (
              <div
                key={`${line.label}-${index}`}
                className={cn(
                  'flex flex-wrap justify-between gap-x-3 text-body',
                  line.emphasis === 'total' && 'border-t border-line pt-2'
                )}
              >
                <dt className="text-ink-muted">{line.label}</dt>
                <dd
                  className={cn(
                    'min-w-0 grow basis-32 text-right tabular-nums',
                    (line.emphasis === 'total' || line.emphasis === 'strong') &&
                      'font-semibold text-ink',
                    line.emphasis === 'credit' && 'text-success',
                    !line.emphasis && 'text-ink'
                  )}
                >
                  {line.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {items}
        {cancellation}
        {policy && <p className="text-caption text-ink-muted">{policy}</p>}
        {primaryAction && (
          <button
            type="button"
            onClick={primaryAction.onClick}
            className={cn(BUTTON_PRIMARY, 'w-full min-h-12')}
          >
            {primaryAction.label}
          </button>
        )}
        {footer && <div className="pt-1">{footer}</div>}
        {help && <div className="mt-auto pt-2">{help}</div>}
      </div>
    </Dialog>
  );
}
