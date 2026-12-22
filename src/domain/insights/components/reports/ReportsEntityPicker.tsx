import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { VerifiedBadge } from '../../../../ui/components/VerifiedBadge';
import type { ReportEntity } from '../../types/report';

interface ReportsEntityPickerProps {
  entities: ReportEntity[];
  onSelect: (entity: ReportEntity) => void;
}

export function ReportsEntityPicker({ entities, onSelect }: ReportsEntityPickerProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <p className="text-body text-ink-muted">{t('insights.reports.pickTitle')}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {entities.map((entity) => (
          <button
            type="button"
            key={entity.id}
            onClick={() => onSelect(entity)}
            className="press min-w-0 rounded-card bg-surface border border-line p-3 flex items-center gap-3 text-left focus-visible:ring-2 focus-visible:ring-teal-400/50"
          >
            {/* Com a letra grande, o texto desce para baixo da foto em vez de espremer (P17). */}
            <span className="flex-1 min-w-0 flex flex-wrap items-center gap-3">
              <span className="size-14 shrink-0 rounded-control overflow-hidden bg-ink/[0.06]">
                {entity.image && (
                  <img
                    src={entity.image}
                    alt=""
                    width={56}
                    height={56}
                    loading="lazy"
                    className="size-full object-cover"
                  />
                )}
              </span>
              <span className="flex-1 min-w-[min(8rem,100%)]">
                <span className="flex items-center gap-1.5 min-w-0">
                  <span className="text-body font-semibold text-ink break-words min-w-0">
                    {entity.name}
                  </span>
                  {entity.type === 'items' &&
                    entity.isVerified &&
                    !entity.isVerificationSuspended && (
                      <VerifiedBadge size="sm" className="shrink-0" />
                    )}
                </span>
                <span className="block text-meta text-ink-muted break-words">
                  {[
                    t(
                      entity.type === 'items'
                        ? 'insights.reports.typeBusiness'
                        : 'insights.reports.typeEvent'
                    ),
                    entity.location,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
            </span>
            <ChevronRight size={16} className="shrink-0 text-ink-subtle" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}
