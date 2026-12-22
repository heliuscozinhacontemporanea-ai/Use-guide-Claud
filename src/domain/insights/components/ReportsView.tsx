import { ChevronLeft, Lock } from 'lucide-react';
import { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '../../../ui/components/ErrorState';
import { ListEmpty, ListLoading } from '../../../ui/components/ListState';
import { TextButton } from '../../../ui/components/TextButton';
import { VerifiedBadge } from '../../../ui/components/VerifiedBadge';
import { ScreenFallback } from '../../../ui/lazy/DelayedFallback';
import { lazyNamed } from '../../../ui/lazy/lazyNamed';
import type { GuideItem } from '../../guide';
import { useEntityReport } from '../hooks/useEntityReport';
import type { ReportEntity } from '../types/report';
import { PendingReviewsPanel } from './reports/PendingReviewsPanel';
import { ReportsEntityPicker } from './reports/ReportsEntityPicker';
import { ReportsStatsGrid } from './reports/ReportsStatsGrid';

// O Recharts só é baixado quando o relatório abre (DESIGN.md P11).
const ReportsViewsChart = lazyNamed(
  () => import('./reports/ReportsViewsChart'),
  'ReportsViewsChart'
);

interface ReportsViewProps {
  partnerId: string;
  items: GuideItem[];
  events: GuideItem[];
  /** Avaliações sem resposta por item, contadas no servidor (a lista carrega só as recentes). */
  unansweredByItem?: Record<string, number>;
}

function toEntity(item: GuideItem, type: ReportEntity['type']): ReportEntity {
  return {
    id: item.id,
    type,
    name: item.name,
    image: item.image,
    location: item.location,
    isVerified: item.isVerified,
    isVerificationSuspended: item.isVerificationSuspended,
  };
}

export function ReportsView({ items, events, unansweredByItem }: ReportsViewProps) {
  const { t } = useTranslation();
  const entities = [
    ...items.map((item) => toEntity(item, 'items')),
    ...events.map((event) => toEntity(event, 'events')),
  ];
  const [selected, setSelected] = useState<ReportEntity | null>(
    entities.length === 1 ? (entities[0] ?? null) : null
  );
  const report = useEntityReport(selected);

  if (entities.length === 0) {
    return <ListEmpty message={t('insights.reports.empty')} />;
  }

  if (!selected) {
    return <ReportsEntityPicker entities={entities} onSelect={setSelected} />;
  }

  const canGoBack = entities.length > 1;

  const pendingReviews = (
    <PendingReviewsPanel
      reviews={report.reviews}
      onReplied={report.markReplied}
      pendingTotal={unansweredByItem?.[selected.id]}
    />
  );

  return (
    <div className="space-y-6">
      <div>
        {canGoBack && (
          <TextButton
            onClick={() => setSelected(null)}
            aria-label={t('insights.reports.seeAllLabel')}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            {t('insights.reports.seeAll')}
          </TextButton>
        )}
        <h2 className="text-heading font-display font-bold text-ink flex items-center gap-1.5">
          <span className="min-w-0 break-words">{selected.name}</span>
          {selected.type === 'items' &&
            selected.isVerified &&
            !selected.isVerificationSuspended && <VerifiedBadge size="md" className="shrink-0" />}
        </h2>
        <p className="text-meta text-ink-muted">
          {t(
            selected.type === 'items'
              ? 'insights.reports.typeBusiness'
              : 'insights.reports.typeEvent'
          )}
        </p>
      </div>

      {report.loading ? (
        <ListLoading label={t('insights.reports.loading')} />
      ) : report.error ? (
        <ErrorState message={t('insights.reports.loadError')} onRetry={report.reload} />
      ) : report.statsLocked || !report.stats ? (
        <>
          <div className="p-4 rounded-card border border-warn-line bg-warn-soft flex items-start gap-3">
            <Lock size={20} className="text-warn shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <h3 className="text-body font-semibold text-ink">
                {t('insights.reports.planRequiredTitle')}
              </h3>
              <p className="text-control text-ink-muted">{t('insights.reports.planRequired')}</p>
            </div>
          </div>
          {pendingReviews}
        </>
      ) : (
        <>
          <ReportsStatsGrid stats={report.stats} />
          <Suspense fallback={<ScreenFallback className="p-0" />}>
            <ReportsViewsChart history={report.stats.history} />
          </Suspense>
          {pendingReviews}
        </>
      )}
    </div>
  );
}
