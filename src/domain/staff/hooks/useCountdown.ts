import { useCallback, useEffect, useState } from 'react';

/**
 * Segundos que faltam até `until` (ms), de 1 em 1 (CV3: reenviar o link só depois de 60 s). Conta pelo
 * relógio, não pelos ticks: a aba em segundo plano não atrasa a contagem.
 */
export function useCountdown(until: number | null): number {
  const remainingAt = useCallback(
    () => (until ? Math.max(0, Math.ceil((until - Date.now()) / 1000)) : 0),
    [until]
  );
  const [remaining, setRemaining] = useState(remainingAt);
  useEffect(() => {
    setRemaining(remainingAt());
    if (!until) return;
    const timer = window.setInterval(() => {
      const next = remainingAt();
      setRemaining(next);
      if (next === 0) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [until, remainingAt]);
  return remaining;
}
