import { CircleCheckBig } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** "Nada para você agora" (IN0b): estado vazio claro, no lugar da lista. */
export function StaffHomeEmpty() {
  const { t } = useTranslation();
  return (
    <div className="rounded-card border border-line bg-surface px-3 py-7 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-card border border-line bg-app text-ink">
        <CircleCheckBig size={26} aria-hidden="true" />
      </span>
      <p className="mt-3.5 text-title font-semibold text-ink break-words">{t('home.emptyTitle')}</p>
      <p className="mt-1.5 text-meta text-ink-muted break-words">{t('home.emptyBody')}</p>
    </div>
  );
}
