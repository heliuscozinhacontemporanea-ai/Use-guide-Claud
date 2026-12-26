import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { listMyRefundRecoveriesUseCase } from '../../application/usecases/listMyRefundRecoveriesUseCase';
import {
  MyRefundRecoveriesContext,
  type MyRefundRecoveriesState,
} from '../../hooks/myRefundRecoveriesContext';
import type { MyRefundRecovery } from '../../types/refundRecovery';

/**
 * Busca uma vez o dinheiro que não chegou pelo Stripe: os reembolsos, em Compras (D56), ou as vendas que vão
 * por Pix, no painel (D57). Quem compra e vende com a mesma conta vê cada coisa no lugar dela.
 */
export function MyRefundRecoveriesProvider({
  side = 'buyer',
  children,
}: {
  side?: 'buyer' | 'seller';
  children: ReactNode;
}) {
  const [recoveries, setRecoveries] = useState<MyRefundRecovery[]>([]);
  const [status, setStatus] = useState<MyRefundRecoveriesState['status']>('loading');

  const reload = useCallback(
    () =>
      listMyRefundRecoveriesUseCase()
        .then((rows) => {
          setRecoveries(
            rows.filter(
              // Encerrada por contestação, a venda mostra a contestação, e não o Pix que não saiu.
              ({ sourceKind, status: step }) =>
                side === 'buyer'
                  ? sourceKind !== 'partner_share'
                  : sourceKind === 'partner_share' && step !== 'settled_by_dispute'
            )
          );
          setStatus('ready');
        })
        // Sem esta lista, a compra continua com o próprio status; o aviso no app já trouxe a pessoa.
        .catch(() => setStatus('error')),
    [side]
  );
  useEffect(() => {
    void reload();
  }, [reload]);

  const update = useCallback(
    (changed: MyRefundRecovery) =>
      setRecoveries((current) =>
        current.map((recovery) => (recovery.id === changed.id ? changed : recovery))
      ),
    []
  );
  const value = useMemo(
    () => ({ recoveries, status, update, reload }),
    [recoveries, status, update, reload]
  );
  return (
    <MyRefundRecoveriesContext.Provider value={value}>
      {children}
    </MyRefundRecoveriesContext.Provider>
  );
}
