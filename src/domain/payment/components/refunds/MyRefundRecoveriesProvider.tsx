import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { listMyRefundRecoveriesUseCase } from '../../application/usecases/listMyRefundRecoveriesUseCase';
import { MyRefundRecoveriesContext } from '../../hooks/myRefundRecoveriesContext';
import type { BuyerRefundRecovery } from '../../types/refundRecovery';

/** Busca uma vez os reembolsos que não chegaram, para a lista de compras e a folha de cada uma (D56). */
export function MyRefundRecoveriesProvider({ children }: { children: ReactNode }) {
  const [recoveries, setRecoveries] = useState<BuyerRefundRecovery[]>([]);

  const reload = useCallback(
    () =>
      listMyRefundRecoveriesUseCase()
        .then(setRecoveries)
        // Sem esta lista, a compra continua com o próprio status; o aviso no app já trouxe a pessoa.
        .catch(() => undefined),
    []
  );
  useEffect(() => {
    void reload();
  }, [reload]);

  const update = useCallback(
    (changed: BuyerRefundRecovery) =>
      setRecoveries((current) =>
        current.map((recovery) => (recovery.id === changed.id ? changed : recovery))
      ),
    []
  );
  const value = useMemo(() => ({ recoveries, update, reload }), [recoveries, update, reload]);
  return (
    <MyRefundRecoveriesContext.Provider value={value}>
      {children}
    </MyRefundRecoveriesContext.Provider>
  );
}
