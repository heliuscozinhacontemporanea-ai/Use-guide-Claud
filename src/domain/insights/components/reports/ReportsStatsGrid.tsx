import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { StatTile } from '../../../../ui/components/StatTile';
import type { ItemStats } from '../../types/interaction';
import { audienceShare } from '../../utils/audienceShare';

interface ReportsStatsGridProps {
  stats: ItemStats;
}

export function ReportsStatsGrid({ stats }: ReportsStatsGridProps) {
  const { t, i18n } = useTranslation();
  const numberFormat = new Intl.NumberFormat(i18n.language);
  const percentFormat = new Intl.NumberFormat(i18n.language, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const share = audienceShare(stats);
  const audience = share
    ? [
        { key: 'signedIn', value: share.signedIn, color: 'bg-accent' },
        { key: 'anonymous', value: share.anonymous, color: 'bg-ink/30' },
      ]
    : [];

  return (
    <div className="space-y-3">
      {/* Duas colunas; com a letra grande, uma (P17). */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(max(8rem,calc(50%-0.75rem)),100%),1fr))] lg:grid-cols-4 gap-3">
        <StatTile label={t('insights.stats.views')} value={numberFormat.format(stats.views)} />
        <StatTile
          label={t('insights.stats.whatsapp')}
          value={numberFormat.format(stats.whatsapp_click)}
        />
        <StatTile
          label={t('insights.stats.favorites')}
          value={numberFormat.format(stats.favorite)}
        />
        <StatTile label={t('insights.stats.shares')} value={numberFormat.format(stats.share)} />
      </div>

      <section className="rounded-card bg-surface border border-line p-4 sm:p-6 space-y-3">
        <h3 className="text-title font-semibold text-ink">{t('insights.audience.title')}</h3>
        {share ? (
          <>
            <div className="flex h-2 gap-0.5 rounded-full overflow-hidden" aria-hidden="true">
              {audience.map((part) => (
                <div
                  key={part.key}
                  className={part.color}
                  style={{ width: `${part.value * 100}%` }}
                />
              ))}
            </div>
            <dl className="space-y-1.5 text-control">
              {audience.map((part) => (
                <div key={part.key} className="flex flex-wrap justify-between gap-x-3">
                  <dt className="flex-1 min-w-[min(8rem,100%)] flex items-center gap-2 text-ink-muted">
                    <span className={cn('size-2 shrink-0 rounded-full', part.color)} />
                    {t(`insights.audience.${part.key}`)}
                  </dt>
                  <dd className="ml-auto font-semibold text-ink tabular-nums">
                    {percentFormat.format(part.value)}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="text-control text-ink-muted">{t('insights.audience.noViews')}</p>
        )}
      </section>
    </div>
  );
}
