import { useCallback, useEffect, useState } from 'react';
import { listStaffRolesUseCase } from '../application/usecases/listStaffRolesUseCase';
import type { StaffRoleView } from '../types/staffConsole';
import { staffErrorCode } from '../utils/staffErrorCode';

// Os papéis são definidos no código do servidor (§7.10): mudam só com um deploy, então a lista vale
// até a página recarregar.
let cached: StaffRoleView[] | null = null;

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
    listStaffRolesUseCase()
      .then((roles) => {
        cached = roles;
        if (active) setData(roles);
      })
      .catch((failure: unknown) => {
        if (active) setError(staffErrorCode(failure));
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
