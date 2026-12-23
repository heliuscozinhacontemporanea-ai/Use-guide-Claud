import { useCallback, useEffect, useState } from 'react';
import { getSupportConversationUseCase } from '../application/usecases/getSupportConversationUseCase';
import { returnRequestedTicketUseCase } from '../application/usecases/returnRequestedTicketUseCase';
import { writeSupportMessageUseCase } from '../application/usecases/writeSupportMessageUseCase';
import type { SupportCase, SupportConversation } from '../types/supportCase';
import { supportErrorKey } from '../utils/supportErrorKey';

/** Uma conversa aberta; volta a ler quando a pessoa retorna ao app, para mostrar a resposta que chegou. */
export function useSupportConversation(id: string, onChanged: (supportCase: SupportCase) => void) {
  const [conversation, setConversation] = useState<SupportConversation | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setConversation(await getSupportConversationUseCase(id));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  const run = async (action: () => Promise<void>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (cause: unknown) {
      setError(supportErrorKey(cause));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const write = (message: string) =>
    run(async () => {
      const updated = await writeSupportMessageUseCase(id, message);
      setConversation(updated);
      onChanged(updated);
    });

  const giveBack = () =>
    run(async () => {
      onChanged(await returnRequestedTicketUseCase(id));
      await load();
    });

  return { conversation, failed, busy, error, load, write, giveBack };
}
