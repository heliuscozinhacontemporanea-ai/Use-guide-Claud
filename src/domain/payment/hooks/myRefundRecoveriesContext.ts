import { createContext, useContext } from 'react';
import type { BuyerRefundRecovery } from '../types/refundRecovery';

export interface MyRefundRecoveriesState {
  recoveries: BuyerRefundRecovery[];
  update: (recovery: BuyerRefundRecovery) => void;
  reload: () => Promise<void>;
}

export const MyRefundRecoveriesContext = createContext<MyRefundRecoveriesState | null>(null);

export function useMyRefundRecoveries(): MyRefundRecoveriesState {
  const state = useContext(MyRefundRecoveriesContext);
  if (!state) throw new Error('useMyRefundRecoveries precisa de MyRefundRecoveriesProvider.');
  return state;
}
