import { Wrench } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isStaffAuthConfigured } from '../shared/infrastructure/firebase/staffFirebaseAuth';
import { ListLoading } from '../ui/components/ListState';
import { ConsoleErrorBoundary } from './ConsoleErrorBoundary';
import { ConsoleProviders } from './ConsoleProviders';
import { ConsoleNotice } from './layout/ConsoleNotice';

function ConsoleUnavailable() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto max-w-md px-4 pt-24">
      <ConsoleNotice icon={Wrench} title={t('unavailable.title')} body={t('unavailable.body')} />
    </main>
  );
}

/** Raiz do console da equipe (D44): provedores e, sem o locatário da equipe no build, o aviso. */
export function ConsoleApp() {
  const { t } = useTranslation();
  return (
    <ConsoleErrorBoundary>
      <ConsoleProviders>
        {isStaffAuthConfigured() ? (
          <ListLoading label={t('common.loading')} />
        ) : (
          <ConsoleUnavailable />
        )}
      </ConsoleProviders>
    </ConsoleErrorBoundary>
  );
}
