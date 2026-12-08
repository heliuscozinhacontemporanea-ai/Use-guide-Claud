import { Wrench } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StaffSessionProvider } from '../domain/staff';
import { isStaffAuthConfigured } from '../shared/infrastructure/firebase/staffFirebaseAuth';
import { ConsoleErrorBoundary } from './ConsoleErrorBoundary';
import { ConsoleProviders } from './ConsoleProviders';
import { ConsoleRoutes } from './ConsoleRoutes';
import { ConsoleNotice } from './layout/ConsoleNotice';

function ConsoleUnavailable() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto max-w-md px-4 pt-24">
      <ConsoleNotice icon={Wrench} title={t('unavailable.title')} body={t('unavailable.body')} />
    </main>
  );
}

/** Raiz do console da equipe (D44): provedores, a sessão da equipe e as rotas de cada fase dela. */
export function ConsoleApp() {
  return (
    <ConsoleErrorBoundary>
      <ConsoleProviders>
        {isStaffAuthConfigured() ? (
          <StaffSessionProvider>
            <ConsoleRoutes />
          </StaffSessionProvider>
        ) : (
          <ConsoleUnavailable />
        )}
      </ConsoleProviders>
    </ConsoleErrorBoundary>
  );
}
