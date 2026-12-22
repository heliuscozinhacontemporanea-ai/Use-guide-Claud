import { useCallback, useEffect, useState } from 'react';
import { listManagementTicketTypesUseCase } from '../application/usecases/listManagementTicketTypesUseCase';
import { listPublicTicketTypesUseCase } from '../application/usecases/listPublicTicketTypesUseCase';
import type { PublicTicketTypeProjection, TicketType } from '../types/ticketing';

// `error` só diz que a carga falhou: a tela mostra o próprio texto traduzido (AGENTS.md §12.5).

export function usePublicTicketTypes(occurrenceId?: string) {
  const [ticketTypes, setTicketTypes] = useState<PublicTicketTypeProjection[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const reload = useCallback(async () => {
    if (!occurrenceId) {
      setTicketTypes([]);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const list = await listPublicTicketTypesUseCase(occurrenceId);
      setTicketTypes(list);
    } catch (err) {
      console.error('[usePublicTicketTypes]', err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [occurrenceId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ticketTypes, loading, error, reload };
}

export function useManagementTicketTypes(occurrenceId?: string) {
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const reload = useCallback(async () => {
    if (!occurrenceId) {
      setTicketTypes([]);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const list = await listManagementTicketTypesUseCase(occurrenceId);
      setTicketTypes(list);
    } catch (err) {
      console.error('[useManagementTicketTypes]', err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [occurrenceId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ticketTypes, loading, error, reload };
}
