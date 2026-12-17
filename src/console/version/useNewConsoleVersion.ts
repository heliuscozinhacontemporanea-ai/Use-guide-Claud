import { useEffect, useState } from 'react';
import {
  CONSOLE_VERSION_CHECK_MS,
  fetchPublishedConsoleEntry,
  isNewConsoleVersion,
  loadedConsoleEntry,
} from './consoleVersion';

/**
 * Há versão nova do console publicada (D47): confere quando a aba volta a ficar visível e a cada 10
 * minutos com ela aberta. Depois de achar, para de conferir e continua `true`: a faixa não some e nada
 * recarrega sem a pessoa tocar.
 */
export function useNewConsoleVersion({
  loaded: given,
  fetchPublished = fetchPublishedConsoleEntry,
  everyMs = CONSOLE_VERSION_CHECK_MS,
}: {
  loaded?: string | null;
  fetchPublished?: () => Promise<string | null>;
  everyMs?: number;
} = {}): boolean {
  const [loaded] = useState(() => (given === undefined ? loadedConsoleEntry() : given));
  const [outdated, setOutdated] = useState(false);

  useEffect(() => {
    if (outdated || loaded === null) return;
    let alive = true;
    let checking = false;
    const check = async () => {
      // Aba escondida não confere: a volta dela confere na hora.
      if (checking || document.visibilityState === 'hidden') return;
      checking = true;
      const published = await fetchPublished();
      checking = false;
      if (alive && isNewConsoleVersion(loaded, published)) setOutdated(true);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void check();
    };
    const timer = window.setInterval(() => void check(), everyMs);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [outdated, loaded, fetchPublished, everyMs]);

  return outdated;
}
