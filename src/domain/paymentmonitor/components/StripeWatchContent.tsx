import { BookOpen, CircleCheck, Inbox, TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAsyncData } from '../../../shared/hooks/useAsyncData';
import { useMinuteClock } from '../../../shared/hooks/useMinuteClock';
import { cn } from '../../../shared/utils/cn';
import { elapsedText, formatConsoleWhen } from '../../../shared/utils/consoleTime';
import { CardRow, CardRowIcon } from '../../../ui/components/CardRow';
import { type KeyValueItem, KeyValueList } from '../../../ui/components/KeyValueList';
import { ListCard } from '../../../ui/components/ListRows';
import { ListError, ListLoading } from '../../../ui/components/ListState';
import { ConsoleNote } from '../../../ui/console/ConsoleNote';
import { ConsoleSection } from '../../../ui/console/ConsoleSection';
import { getStripeWatchUseCase } from '../application/usecases/getStripeWatchUseCase';
import type { StripeWatch } from '../types/paymentMonitor';
import { paymentMonitorPages } from './paymentMonitorPages';

/** A vigia roda a cada 5 minutos: três rodadas perdidas já são um problema dela. */
const STALE_MS = 15 * 60_000;

/** Vigia dos avisos do Stripe (D56): se as compras pagas estão sendo confirmadas, e o que fazer se não. */
export function StripeWatchContent({
  wide,
  onOpenCase,
}: {
  wide: boolean;
  onOpenCase: (id: string) => void;
}) {
  const { t } = useTranslation();
  const now = useMinuteClock();
  const { data, error, reload } = useAsyncData('stripe-watch', getStripeWatchUseCase);
  // Durante um incidente a tela fica aberta: o número novo aparece sozinho.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `now` existe só para ler de novo.
  useEffect(() => reload(), [now, reload]);
  if (!data) {
    return error ? (
      <ListError
        message={t(`errors.${error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
        onRetry={reload}
      />
    ) : (
      <ListLoading label={t('common.loading')} />
    );
  }
  const todo = t('paymentMonitor.watch.todo');
  return (
    <>
      <Situation watch={data} now={now} />
      <div className={cn(wide && 'grid grid-cols-2 items-start gap-x-8')}>
        <Numbers watch={data} />
        <ConsoleSection title={todo}>
          <ListCard label={todo}>
            {data.alert?.caseId && (
              <CardRow
                leading={<CardRowIcon icon={Inbox} />}
                title={t('paymentMonitor.watch.case')}
                sub={t('paymentMonitor.watch.caseHint')}
                onClick={() => data.alert?.caseId && onOpenCase(data.alert.caseId)}
              />
            )}
            <CardRow
              leading={<CardRowIcon icon={BookOpen} />}
              title={t('paymentMonitor.procedure.title')}
              sub={t('paymentMonitor.procedure.hint')}
              onClick={() => paymentMonitorPages.push({ view: 'procedure' })}
            />
          </ListCard>
        </ConsoleSection>
      </div>
    </>
  );
}

function Situation({ watch, now }: { watch: StripeWatch; now: number }) {
  const { t, i18n } = useTranslation();
  const { alert, checkedAt, waitingPurchases } = watch;
  const text = (key: string, values: Record<string, string | number> = {}) =>
    t(`paymentMonitor.watch.${key}`, values);
  const elapsed = (since: string) => elapsedText(since, new Date(now).toISOString(), t);
  if (!checkedAt || now - Date.parse(checkedAt) > STALE_MS) {
    return (
      <ConsoleNote icon={TriangleAlert} tone="danger">
        <strong>
          {checkedAt ? text('staleTitle', { time: elapsed(checkedAt) }) : text('neverTitle')}
        </strong>{' '}
        {text('staleBody')}
      </ConsoleNote>
    );
  }
  if (!alert) {
    return (
      <ConsoleNote icon={CircleCheck}>
        {text('good', { when: formatConsoleWhen(checkedAt, t, i18n.language, new Date(now)) })}
      </ConsoleNote>
    );
  }
  return (
    <ConsoleNote icon={TriangleAlert} tone="danger">
      <strong>{text(`${alert.problem}Title`, { time: elapsed(alert.since) })}</strong>{' '}
      {waitingPurchases > 0 ? text('waiting', { count: waitingPurchases }) : text('noneWaiting')}{' '}
      {text(`${alert.problem}Body`)}
    </ConsoleNote>
  );
}

function Numbers({ watch }: { watch: StripeWatch }) {
  const { t, i18n } = useTranslation();
  const label = t('paymentMonitor.watch.events');
  const number = new Intl.NumberFormat(i18n.language);
  const row = (
    key: 'failures' | 'waitingLabel' | 'recovered',
    count: number,
    tone: KeyValueItem['tone']
  ): KeyValueItem => ({
    key,
    label: t(`paymentMonitor.watch.${key}`),
    value: number.format(count),
    tone: count > 0 ? tone : undefined,
  });
  return (
    <ConsoleSection title={label}>
      <KeyValueList
        label={label}
        items={[
          {
            key: 'last',
            label: t('paymentMonitor.watch.last'),
            value: watch.lastReceivedAt
              ? formatConsoleWhen(watch.lastReceivedAt, t, i18n.language)
              : t('common.none'),
          },
          row('failures', watch.failuresLastHour, 'danger'),
          row('waitingLabel', watch.waitingPurchases, 'warn'),
          {
            ...row('recovered', watch.recoveredPurchases, 'success'),
            value: t('paymentMonitor.watch.inDay', {
              total: number.format(watch.recoveredPurchases),
            }),
          },
        ]}
      />
    </ConsoleSection>
  );
}
