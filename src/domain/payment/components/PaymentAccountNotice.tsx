import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../../../ui/components/Dialog';
import { PartnerStripeConnectPortal } from './PartnerStripeConnectPortal';
import { BUTTON_PRIMARY } from '../../../ui/styles/controls';

/**
 * Aviso de uma linha para telas de venda: a configuração financeira abre numa folha, em vez de um
 * cartão de Recebimentos dentro da lista (planos de cor empilhados).
 */
export function PaymentAccountNotice({
  message,
  onClosed,
}: {
  message: string;
  /** Ao fechar a folha, a tela de venda relê o status das contas. */
  onClosed?: () => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 p-3 rounded-control bg-warn-soft border border-warn-line">
        <AlertTriangle size={16} className="shrink-0 text-warn" aria-hidden="true" />
        <p className="flex-1 min-w-[min(12rem,100%)] text-meta text-warn break-words">{message}</p>
        <button type="button" onClick={() => setOpen(true)} className={BUTTON_PRIMARY}>
          {t('receivables.notice.open')}
        </button>
      </div>
      {/* Os termos de dentro do portal entram como página desta folha (D38). */}
      <Dialog
        size="full"
        pages
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) onClosed?.();
        }}
        title={t('paymentAccounts.title')}
        description={t('paymentAccounts.subtitle')}
        className="sm:max-w-2xl"
      >
        <PartnerStripeConnectPortal bare />
      </Dialog>
    </>
  );
}
