import { CircleCheckBig } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StaffEmptyState } from '../layout/StaffEmptyState';

/** "Nada para você agora" (IN0b). */
export function StaffHomeEmpty() {
  const { t } = useTranslation();
  return (
    <StaffEmptyState
      icon={CircleCheckBig}
      title={t('home.emptyTitle')}
      body={t('home.emptyBody')}
    />
  );
}
