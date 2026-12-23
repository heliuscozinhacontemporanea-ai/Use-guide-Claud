import { BriefcaseBusiness } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Topo pequeno das telas de fora da sessão que só confirmam algo (CA1 a CA3b): a marca e o console. */
export function StaffConsoleMark() {
  const { t } = useTranslation();
  return (
    <header className="pt-16 text-center">
      <BriefcaseBusiness size={24} className="mx-auto text-ink" aria-hidden="true" />
      <p className="mt-2 text-meta text-ink-muted break-words">{t('brand.team')}</p>
    </header>
  );
}
