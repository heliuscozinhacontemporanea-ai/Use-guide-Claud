import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { ResumeCheck } from '../utils/resumePurchase';

/**
 * Confere uma vez se cada compra parada ainda tem lugar; `undefined` enquanto confere. Sem resposta, vale
 * como aberta: o anúncio mostra o que há de verdade.
 */
export function useResumeChecks<Purchase extends { id: string }, Choice>(
  purchases: Purchase[],
  check: (purchase: Purchase) => Promise<ResumeCheck<Choice>>
): Record<string, ResumeCheck<Choice> | undefined> {
  const [checks, setChecks] = useState<Record<string, ResumeCheck<Choice>>>({});
  const asked = useRef(new Set<string>());

  const ask = useEffectEvent(() => {
    for (const purchase of purchases) {
      if (asked.current.has(purchase.id)) continue;
      asked.current.add(purchase.id);
      check(purchase)
        .catch((): ResumeCheck<Choice> => ({ state: 'open', choice: null }))
        .then((result) => setChecks((current) => ({ ...current, [purchase.id]: result })));
    }
  });
  const ids = purchases.map(({ id }) => id).join(' ');
  // biome-ignore lint/correctness/useExhaustiveDependencies: confere de novo quando a lista muda.
  useEffect(() => ask(), [ids]);

  return checks;
}
