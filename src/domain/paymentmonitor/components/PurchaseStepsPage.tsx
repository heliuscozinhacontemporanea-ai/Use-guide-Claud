import { Info, TrendingDown } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAsyncData } from '../../../shared/hooks/useAsyncData';
import { CardRow, CardRowIcon } from '../../../ui/components/CardRow';
import { ListCard } from '../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../ui/components/ListState';
import { SegmentedControl } from '../../../ui/components/SegmentedControl';
import { StatusText } from '../../../ui/components/StatusText';
import { ConsoleScreen } from '../../../ui/console/ConsoleScreen';
import { ConsoleSection } from '../../../ui/console/ConsoleSection';
import { getPurchaseStepsUseCase } from '../application/usecases/getPurchaseStepsUseCase';
import type { PurchaseFunnel, PurchaseStepsPeriod } from '../types/paymentMonitor';
import {
  allPurchases,
  biggestDrop,
  type PurchaseStepRow,
  purchaseStepRows,
  wholePercent,
} from '../utils/purchaseSteps';

const PERIODS: readonly PurchaseStepsPeriod[] = ['7', '30', '90'];

/** Quantidade e percentual no idioma da pessoa. */
function useFigures() {
  const { i18n } = useTranslation();
  const number = new Intl.NumberFormat(i18n.language);
  const percent = new Intl.NumberFormat(i18n.language, { style: 'percent' });
  return {
    number: (value: number) => number.format(value),
    percent: (whole: number) => percent.format(whole / 100),
  };
}

/** Em que ponto as pessoas desistem da compra (D57): só quantidades por dia, sem quem comprou. */
export function PurchaseStepsPage() {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<PurchaseStepsPeriod>('7');
  const { data, error, reload } = useAsyncData(`purchase-steps-${period}`, () =>
    getPurchaseStepsUseCase(period)
  );
  return (
    <ConsoleScreen wide>
      <SegmentedControl
        label={t('paymentMonitor.steps.period')}
        options={PERIODS.map((days) => ({
          value: days,
          label: t('paymentMonitor.steps.days', { days }),
        }))}
        value={period}
        onChange={setPeriod}
      />
      {data ? (
        <Funnel funnel={data} />
      ) : error ? (
        <ListError
          message={t(`errors.${error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          onRetry={reload}
        />
      ) : (
        <ListLoading label={t('common.loading')} />
      )}
    </ConsoleScreen>
  );
}

function Funnel({ funnel }: { funnel: PurchaseFunnel }) {
  const { t } = useTranslation();
  const total = allPurchases(funnel);
  if (Object.values(total).every((count) => count === 0)) {
    return <ListEmpty message={t('paymentMonitor.steps.none')} />;
  }
  const rows = purchaseStepRows(total);
  return (
    <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8">
      <ConsoleSection
        title={t('paymentMonitor.steps.rate', { count: wholePercent(total.paid, total.chosen) })}
      >
        <Steps rows={rows} />
      </ConsoleSection>
      <div className="min-w-0">
        <WhereTheyStop rows={rows} />
        <ByKind funnel={funnel} />
        <p className="mt-4 flex items-start gap-2 px-1 text-meta text-ink-muted">
          <Info size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span className="min-w-0 break-words">{t('paymentMonitor.steps.privacy')}</span>
        </p>
      </div>
    </div>
  );
}

function Steps({ rows }: { rows: PurchaseStepRow[] }) {
  const { t } = useTranslation();
  const { number, percent } = useFigures();
  const widest = Math.max(...rows.map(({ count }) => count));
  return (
    <ol className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
      {rows.map(({ step, count, drop }) => (
        <li key={step} className="space-y-2 px-4 py-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="min-w-0 break-words text-body font-semibold text-ink">
              {t(`paymentMonitor.steps.names.${step}`)}
            </span>
            <span className="ml-auto text-body font-bold text-ink tabular-nums">
              {number(count)}
            </span>
          </div>
          {/* O número ao lado já diz o tamanho; a barra é só o desenho dele. */}
          <div
            aria-hidden="true"
            className="h-2 rounded-r-[4px] bg-accent"
            style={{ width: `${(count / widest) * 100}%` }}
          />
          {drop && (
            <p className="text-meta text-ink-muted">
              {t('paymentMonitor.steps.stopped', {
                count: drop.count,
                total: number(drop.count),
                percent: percent(drop.percent),
              })}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

function WhereTheyStop({ rows }: { rows: PurchaseStepRow[] }) {
  const { t } = useTranslation();
  const { number, percent } = useFigures();
  const drop = biggestDrop(rows);
  if (!drop) return null;
  const title = t('paymentMonitor.steps.where');
  return (
    <ConsoleSection title={title}>
      <ListCard label={title}>
        <CardRow
          leading={<CardRowIcon icon={TrendingDown} warn />}
          title={t(`paymentMonitor.steps.before.${drop.step}.title`)}
          sub={t(`paymentMonitor.steps.before.${drop.step}.text`, {
            count: drop.count,
            total: number(drop.count),
            from: number(drop.from),
          })}
          aside={<StatusText tone="warn">{percent(drop.percent)}</StatusText>}
        />
      </ListCard>
    </ConsoleSection>
  );
}

function ByKind({ funnel }: { funnel: PurchaseFunnel }) {
  const { t } = useTranslation();
  const { number, percent } = useFigures();
  const title = t('paymentMonitor.steps.byKind');
  return (
    <ConsoleSection title={title}>
      <ListCard label={title}>
        {(['tickets', 'bookings'] as const).map((kind) => {
          const { chosen, paid } = funnel[kind];
          return (
            <CardRow
              key={kind}
              title={t(`paymentMonitor.steps.${kind}`)}
              sub={[
                t('paymentMonitor.steps.chose', { count: chosen, total: number(chosen) }),
                t('paymentMonitor.steps.paid', { count: paid, total: number(paid) }),
              ].join(t('common.listSeparator'))}
              aside={
                chosen > 0 && (
                  <span className="text-body font-bold text-ink tabular-nums">
                    {percent(wholePercent(paid, chosen))}
                  </span>
                )
              }
            />
          );
        })}
      </ListCard>
    </ConsoleSection>
  );
}
