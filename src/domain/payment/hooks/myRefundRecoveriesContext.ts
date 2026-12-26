import { createContext, useContext } from 'react';
import type { MyRefundRecovery } from '../types/refundRecovery';
import type { SaleRef } from '../types/paymentDispute';
import { isSameSale } from '../utils/disputeView';

export interface MyRefundRecoveriesState {
  recoveries: MyRefundRecovery[];
  status: 'loading' | 'ready' | 'error';
  update: (recovery: MyRefundRecovery) => void;
  reload: () => Promise<void>;
}

export const MyRefundRecoveriesContext = createContext<MyRefundRecoveriesState | null>(null);

export function useMyRefundRecoveries(): MyRefundRecoveriesState {
  const state = useContext(MyRefundRecoveriesContext);
  if (!state) throw new Error('useMyRefundRecoveries precisa de MyRefundRecoveriesProvider.');
  return state;
}

/** A venda que vai por Pix. O extrato também abre fora do painel, sem o provider: lá, só o repasse aparece. */
export function usePixShareOf(): (sale: {
  referenceType: string;
  referenceId: string;
}) => MyRefundRecovery | undefined {
  const recoveries = useContext(MyRefundRecoveriesContext)?.recoveries;
  return (sale) =>
    recoveries?.find(
      (recovery) => recovery.sourceKind === 'partner_share' && isSameSale(recovery, sale as SaleRef)
    );
}
