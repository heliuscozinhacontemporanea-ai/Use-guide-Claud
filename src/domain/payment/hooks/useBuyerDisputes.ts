import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { StatusTone } from '../../../ui/components/StatusText';
import { listBuyerDisputesUseCase } from '../application/usecases/listBuyerDisputesUseCase';
import type { BuyerDispute } from '../types/paymentDispute';
import { isSameSale } from '../utils/disputeView';

type SaleKey = { referenceType: string; referenceId: string };

/** Contestações de quem comprou, para a lista de compras e a folha de cada uma (D56). */
export function useBuyerDisputes() {
  const { t } = useTranslation();
  const [disputes, setDisputes] = useState<BuyerDispute[]>([]);
  useEffect(() => {
    let active = true;
    listBuyerDisputesUseCase()
      .then((found) => active && setDisputes(found))
      // Sem esta lista, a compra continua com o próprio status "Em disputa".
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const disputeOf = (sale: SaleKey) => disputes.find((dispute) => isSameSale(dispute, sale));
  return {
    disputeOf,
    /** A linha da compra que o banco devolveu; aberta, o status dela já diz "Em disputa". */
    rowStatusOf: (sale: SaleKey): { tone: StatusTone; text: string } | null =>
      disputeOf(sale)?.status === 'returned'
        ? { tone: 'muted', text: t('disputes.purchase.row') }
        : null,
  };
}
