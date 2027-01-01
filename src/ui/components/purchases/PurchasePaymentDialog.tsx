import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../Dialog';

/**
 * Página "Pagar" (D56), por cima da compra ou de Compras. O título acompanha o momento: pagar, e depois
 * o que aconteceu com o pagamento.
 */
export function PurchasePaymentDialog({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: (onPayingChange: (paying: boolean) => void) => ReactNode;
}) {
  const { t } = useTranslation();
  const [paying, setPaying] = useState(true);
  return (
    <Dialog
      pages
      size="full"
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={t(paying ? 'checkout.payTitle' : 'checkout.resultTitle')}
    >
      {children(setPaying)}
    </Dialog>
  );
}
