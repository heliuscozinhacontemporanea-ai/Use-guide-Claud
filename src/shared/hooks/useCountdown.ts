import { useEffect, useState } from 'react';

const WARNING_MS = 2 * 60_000;

/** Quanto falta para `deadlineAt` (relógio do aparelho), de segundo em segundo; `null` sem prazo. */
export function useCountdown(deadlineAt: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (deadlineAt === null) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, [deadlineAt]);

  if (deadlineAt === null) return null;
  const seconds = Math.ceil(Math.max(0, deadlineAt - now) / 1_000);
  return {
    clock: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`,
    ending: seconds * 1_000 <= WARNING_MS,
  };
}
