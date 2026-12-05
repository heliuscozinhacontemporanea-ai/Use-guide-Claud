import { useEffect } from 'react';
import { UserRole, useAuthContext } from '../../auth';
import { AdminPanel, type AdminPanelProps } from './AdminPanel';
import { AdminAccessDenied } from './subcomponents/AdminAccessDenied';
import { useLocalizedRouting } from '../../../shared/hooks/useLocalizedRouting';

export function AdminDispatcher(slots: AdminPanelProps = {}) {
  const { goTo } = useLocalizedRouting();
  const { user, loading } = useAuthContext();

  useEffect(() => {
    if (!loading && !user) {
      goTo('explore');
    }
  }, [user, loading, goTo]);

  // Conferindo a credencial: o próprio painel mostra a moldura (D40); sem acesso, a tela traduzida.
  if (!loading && !user) {
    return null;
  }

  if (!loading && user?.role !== UserRole.ADMIN) {
    return <AdminAccessDenied onBack={() => goTo('explore')} />;
  }

  return <AdminPanel {...slots} />;
}
