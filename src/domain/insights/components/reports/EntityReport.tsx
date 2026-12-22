import { Lock } from 'lucide-react';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '../../../../ui/components/ErrorState';
import { ListLoading } from '../../../../ui/components/ListState';
import { ScreenFallback } from '../../../../ui/lazy/DelayedFallback';
import { lazyNamed } from '../../../../ui/lazy/lazyNamed';
import { useEntityReport } from '../../hooks/useEntityReport';
import type { ReportEntity } from '../../types/report';
import { PendingReviewsPanel } from './PendingReviewsPanel';
import { ReportsStatsGrid } from './ReportsStatsGrid';

// O Recharts só é baixado quando o relatório abre (DESIGN.md P11).
const ReportsViewsChart = lazyNamed(() => import('./ReportsViewsChart'), 'ReportsViewsChart');

/** Visitas (com o plano, D11) e avaliações sem resposta de um item. */
export function EntityReport({
  entity,
  pendingTotal,
}: {
  entity: ReportEntity;
  pendingTotal?: number;
}) {
  const { t } = useTranslation();
  const report = useEntityReport(entity);

  if (report.loading) return <ListLoading label={t('insights.reports.loading')} />;
  if (report.error) {
    return <ErrorState message={t('insights.reports.loadError')} onRetry={report.reload} />;
  }

  return (
    <div className="space-y-6">
      {report.statsLocked || !report.stats ? (
        <div className="p-4 rounded-card border border-warn-line bg-warn-soft flex items-start gap-3">
          <Lock size={20} className="text-warn shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-body font-semibold text-ink">
              {t('insights.reports.planRequiredTitle')}
            </h3>
            <p className="text-control text-ink-muted">{t('insights.reports.planRequired')}</p>
          </div>
        </div>
      ) : (
        <>
          <ReportsStatsGrid stats={report.stats} />
          <Suspense fallback={<ScreenFallback className="p-0" />}>
            <ReportsViewsChart history={report.stats.history} />
          </Suspense>
        </>
      )}
      <PendingReviewsPanel
        reviews={report.reviews}
        onReplied={report.markReplied}
        pendingTotal={pendingTotal}
      />
    </div>
  );
}
