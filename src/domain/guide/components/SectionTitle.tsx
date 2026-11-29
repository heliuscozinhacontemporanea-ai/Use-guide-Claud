import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { TextButton } from '../../../ui/components/TextButton';

interface SectionTitleProps {
  title: string;
  subtitle?: string;
  onSeeAll?: () => void;
  /** "Ver todas" quando a seção é de palavra feminina (experiências, atrações, dicas). */
  seeAllGender?: 'female';
}

/** Título de seção das vitrines (DESIGN.md P4, D37): `text-title` e "Ver todos" em texto. */
export function SectionTitle({ title, subtitle, onSeeAll, seeAllGender }: SectionTitleProps) {
  const { t } = useTranslation();
  return (
    <div className="px-4 min-h-11 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-title font-semibold text-ink truncate">{title}</h2>
        {subtitle && <p className="text-meta text-ink-muted">{subtitle}</p>}
      </div>
      {onSeeAll && (
        <TextButton tone="accent" onClick={onSeeAll} className="shrink-0 gap-0.5">
          {t('explore.sections.seeAll', { context: seeAllGender })}
          <ChevronRight size={16} aria-hidden="true" />
        </TextButton>
      )}
    </div>
  );
}
