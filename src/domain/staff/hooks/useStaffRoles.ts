import { useCallback, useEffect, useState } from 'react';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import { listStaffRolesUseCase } from '../application/usecases/listStaffRolesUseCase';
import type { StaffRoleView } from '../types/staffConsole';

// Os papéis são definidos no código do servidor (§7.10): mudam só com um deploy, então a lista vale
// até a página recarregar.
let cached: StaffRoleView[] | null = null;
// Um pedido só para quem chamar ao mesmo tempo (o StrictMode monta a tela duas vezes).
let pending: Promise<StaffRoleView[]> | null = null;

function fetchRoles(): Promise<StaffRoleView[]> {
  pending ??= listStaffRolesUseCase().then(
    (roles) => {
      cached = roles;
      return roles;
    },
    (failure: unknown) => {
      pending = null;
      throw failure;
    }
  );
  return pending;
}

/** Papéis da equipe (treinamento, Equipe › Papéis), com carregando, erro e tentar de novo. */
export function useStaffRoles(): {
  data: StaffRoleView[] | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
} {
  const [data, setData] = useState<StaffRoleView[] | null>(cached);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;
    setError(null);
    fetchRoles()
      .then((roles) => {
        if (active) setData(roles);
      })
      .catch((failure: unknown) => {
        if (active) setError(stableErrorCode(failure));
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => (cached ? undefined : load()), [load]);

  const retry = useCallback(() => {
    load();
  }, [load]);
  return { data, loading: !data && !error, error, retry };
}
