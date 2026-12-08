import { useTranslation } from 'react-i18next';

/** "Passo 1 de 3" acima do título de cada passo do primeiro acesso. */
export function StaffStepCaption({ step }: { step: 1 | 2 | 3 }) {
  const { t } = useTranslation();
  return (
    <p className="mb-1.5 text-caption text-ink-muted">
      {t('firstAccess.step', { n: step, total: 3 })}
    </p>
  );
}
