import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../../../ui/components/Dialog';
import { ScreenFallback } from '../../../ui/lazy/DelayedFallback';
import { lazyNamed } from '../../../ui/lazy/lazyNamed';

const NotificationSettingsView = lazyNamed(
  () => import('./NotificationSettingsView'),
  'NotificationSettingsView'
);

interface NotificationSettingsPageProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPartner: boolean;
}

/**
 * Configurações aberta pelo "…" da central: página dentro da central, entrando da direita, com o `<`
 * voltando à lista (DESIGN.md §8, uma folha por vez; D38, item 5).
 */
export function NotificationSettingsPage({
  open,
  onOpenChange,
  isPartner,
}: NotificationSettingsPageProps) {
  const { t } = useTranslation();
  return (
    <Dialog size="full" open={open} onOpenChange={onOpenChange} title={t('notify.center.settings')}>
      <Suspense fallback={<ScreenFallback />}>
        <NotificationSettingsView isPartner={isPartner} />
      </Suspense>
    </Dialog>
  );
}
