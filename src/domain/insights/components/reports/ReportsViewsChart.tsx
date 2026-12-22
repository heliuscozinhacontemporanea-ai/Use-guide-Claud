import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { InteractionHistoryItem } from '../../types/interaction';

interface ReportsViewsChartProps {
  history: InteractionHistoryItem[];
}

// O Recharts recebe a cor como atributo do SVG; as variáveis do tema acompanham claro e escuro.
const AXIS_TICK = { fill: 'var(--ug-ink-muted)', fontSize: '0.75rem' };

/** Quanto a letra da pessoa é maior que a padrão: o Recharts mede os eixos em px (DESIGN.md P17). */
function letterScale(): number {
  return parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
}

export function ReportsViewsChart({ history }: ReportsViewsChartProps) {
  const { t } = useTranslation();
  const lastIndex = history.length - 1;
  const scale = letterScale();

  return (
    <section className="rounded-card bg-surface border border-line p-4 sm:p-6 space-y-4">
      <div>
        <h3 className="text-title font-semibold text-ink">{t('insights.chart.title')}</h3>
        <p className="text-meta text-ink-muted">{t('insights.chart.subtitle')}</p>
      </div>

      <div className="h-56 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={history} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--ug-line)" vertical={false} />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={AXIS_TICK}
              tickMargin={8}
              height={30 * scale}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={AXIS_TICK}
              tickCount={4}
              width={36 * scale}
              allowDecimals={false}
            />
            <Tooltip
              cursor={{ fill: 'var(--ug-surface)' }}
              wrapperStyle={{ maxWidth: '100%' }}
              contentStyle={{
                backgroundColor: 'var(--ug-sheet)',
                border: '1px solid var(--ug-line)',
                borderRadius: '12px',
                whiteSpace: 'normal',
              }}
              itemStyle={{ color: 'var(--ug-ink)', fontSize: '0.8125rem', fontWeight: 600 }}
              labelStyle={{ color: 'var(--ug-ink-muted)', fontSize: '0.75rem' }}
            />
            <Bar
              dataKey="views"
              name={t('insights.chart.series')}
              radius={[4, 4, 0, 0]}
              maxBarSize={40}
            >
              {history.map((entry, index) => (
                <Cell
                  key={entry.date}
                  fill="var(--ug-accent)"
                  fillOpacity={index === lastIndex ? 1 : 0.45}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <table className="sr-only">
        <caption>{t('insights.chart.title')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('insights.chart.day')}</th>
            <th scope="col">{t('insights.chart.series')}</th>
          </tr>
        </thead>
        <tbody>
          {history.map((entry) => (
            <tr key={entry.date}>
              <th scope="row">{entry.date}</th>
              <td>{entry.views}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
