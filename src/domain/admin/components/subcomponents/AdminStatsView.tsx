import { Calendar, Database, Layers, type LucideIcon, MapPin, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { REGIONS } from '../../../search';
import type { AdminStats } from '../../types/admin';

interface AdminStatsViewProps {
  stats: AdminStats | null;
  categories: Array<{ id: string; label: string; color: string }>;
}

const CARD = 'rounded-card bg-surface border border-line';

function Summary({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number }) {
  const { i18n } = useTranslation();
  return (
    <div className={`${CARD} p-5 flex flex-col items-center text-center gap-2`}>
      <span className="w-11 h-11 rounded-control bg-ink/[0.06] flex items-center justify-center text-ink-muted">
        <Icon size={20} aria-hidden="true" />
      </span>
      <span className="text-heading font-display font-bold text-ink tabular-nums">
        {new Intl.NumberFormat(i18n.language).format(value)}
      </span>
      <span className="text-caption text-ink-muted">{label}</span>
    </div>
  );
}

/** Barras de distribuição; a largura não anima (DESIGN.md P9: só posição, escala e transparência). */
function Distribution({
  icon: Icon,
  title,
  rows,
  total,
}: {
  icon: LucideIcon;
  title: string;
  rows: Array<{ key: string; label: string; count: number }>;
  total: number;
}) {
  const { t, i18n } = useTranslation();
  const percent = new Intl.NumberFormat(i18n.language, { style: 'percent' });
  return (
    <section className={`${CARD} p-5 space-y-4`}>
      <h3 className="text-title font-semibold text-ink flex items-center gap-2">
        <Icon size={20} className="text-ink-muted" aria-hidden="true" />
        {title}
      </h3>
      <ul className="space-y-4">
        {rows.map((row) => {
          const share = total > 0 ? row.count / total : 0;
          return (
            <li key={row.key} className="space-y-1.5">
              <div className="flex justify-between gap-3 text-meta">
                <span className="text-ink-muted">{row.label}</span>
                <span className="text-ink tabular-nums">
                  {t('adminPanel.stats.share', {
                    count: row.count,
                    percent: percent.format(share),
                  })}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-ink/[0.06] overflow-hidden">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${share * 100}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function AdminStatsView({ stats, categories }: AdminStatsViewProps) {
  const { t, i18n } = useTranslation();
  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4" id="stats-summary-grid">
        <Summary icon={Database} label={t('adminPanel.stats.users')} value={stats.totalUsers} />
        <Summary icon={Layers} label={t('adminPanel.stats.items')} value={stats.totalItems} />
        <Summary icon={Calendar} label={t('adminPanel.stats.events')} value={stats.totalEvents} />
        <Summary icon={Star} label={t('adminPanel.stats.reviews')} value={stats.totalReviews} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="distribution-charts-grid">
        <Distribution
          icon={Layers}
          title={t('adminPanel.stats.byCategory')}
          total={stats.totalItems}
          rows={Object.entries(stats.itemsByCategory).map(([category, count]) => ({
            key: category,
            label: categories.find((entry) => entry.id === category)?.label ?? category,
            count,
          }))}
        />
        {/* Regiões ainda as de Jericoacoara (B40). */}
        <Distribution
          icon={MapPin}
          title={t('adminPanel.stats.byRegion')}
          total={stats.totalItems}
          rows={REGIONS.map((region) => ({
            key: region,
            label: region,
            count: stats.itemsByLocation[region] ?? 0,
          }))}
        />
      </div>

      <section className={`${CARD} p-5 flex items-center gap-5`}>
        <span className="w-20 h-20 shrink-0 rounded-card bg-ink/[0.06] flex flex-col items-center justify-center">
          <Star size={20} className="text-star" fill="currentColor" aria-hidden="true" />
          <span className="text-heading font-display font-bold text-ink tabular-nums">
            {new Intl.NumberFormat(i18n.language, {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            }).format(stats.avgRating)}
          </span>
        </span>
        <div className="space-y-1">
          <h3 className="text-title font-semibold text-ink">
            {t('adminPanel.stats.satisfaction')}
          </h3>
          <p className="text-meta text-ink-muted">
            {t('adminPanel.stats.satisfactionHint', { count: stats.totalReviews })}
          </p>
        </div>
      </section>
    </div>
  );
}
