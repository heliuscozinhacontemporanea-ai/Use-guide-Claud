import { useCallback, useEffect, useRef, useState } from 'react';
import { listSellerDisputesUseCase } from '../application/usecases/listSellerDisputesUseCase';
import type { SaleRef, SellerDispute } from '../types/paymentDispute';
import { isSameSale } from '../utils/disputeView';

export type SellerDisputeState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error' }
  | { status: 'ready'; dispute: SellerDispute };

/** A contestação de uma venda. O aviso pode abrir uma que já saiu da lista (só as 50 mais novas). */
export function useSellerDispute({ referenceType, referenceId }: SaleRef) {
  const [state, setState] = useState<SellerDisputeState>({ status: 'loading' });
  const request = useRef(0);
  const load = useCallback(async () => {
    request.current += 1;
    const current = request.current;
    setState({ status: 'loading' });
    const next = await listSellerDisputesUseCase().then(
      (disputes): SellerDisputeState => {
        const dispute = disputes.find((item) => isSameSale(item, { referenceType, referenceId }));
        return dispute ? { status: 'ready', dispute } : { status: 'missing' };
      },
      (): SellerDisputeState => ({ status: 'error' })
    );
    if (request.current === current) setState(next);
  }, [referenceType, referenceId]);
  useEffect(() => {
    void load();
    return () => {
      request.current += 1;
    };
  }, [load]);
  return { state, reload: load };
}
