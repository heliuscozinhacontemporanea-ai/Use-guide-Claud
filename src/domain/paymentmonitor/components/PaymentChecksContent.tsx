import { CircleCheck, GitCompare, TrendingDown, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAsyncData } from '../../../shared/hooks/useAsyncData';
import { formatBusinessDay } from '../../../shared/utils/businessDateTime';
import { cn } from '../../../shared/utils/cn';
import { formatConsoleWhen } from '../../../shared/utils/consoleTime';
import { capitalizeFirst } from '../../../shared/utils/formatters';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { CardRow, CardRowIcon } from '../../../ui/components/CardRow';
import { ListCard } from '../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../ui/components/ListState';
import { StatTile } from '../../../ui/components/StatTile';
import { StatusText } from '../../../ui/components/StatusText';
import { ConsoleSection } from '../../../ui/console/ConsoleSection';
import { getPaymentChecksUseCase } from '../application/usecases/getPaymentChecksUseCase';
import type { PaymentCheckCase, PaymentCheckDay, PaymentChecks } from '../types/paymentMonitor';
import { paymentMonitorPages } from './paymentMonitorPages';

/** Conferência diária dos pagamentos (D56): o que o app corrigiu sozinho e o que espera uma pessoa. */
export function PaymentChecksContent({
  wide,
  onOpenCase,
}: {
  wide: boolean;
  onOpenCase: (id: string) => void;
}) {
  const { t } = useTranslation();
  const { data, error, reload } = useAsyncData('payment-checks', getPaymentChecksUseCase);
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
  return (
    <div className={cn(wide && 'grid grid-cols-2 items-start gap-x-8')}>
      <div className="min-w-0">
        <Today checks={data} />
        {data.cases.length > 0 && <FoundCases cases={data.cases} onOpenCase={onOpenCase} />}
        <Sales />
      </div>
      <LastDays days={data.days} hasToday={data.today !== null} wide={wide} />
    </div>
  );
}

/** Caminho para "Compras por etapa" (D57). */
function Sales() {
  const { t } = useTranslation();
  const title = t('paymentMonitor.steps.section');
  return (
    <ConsoleSection title={title}>
      <ListCard label={title}>
        <CardRow
          leading={<CardRowIcon icon={TrendingDown} />}
          title={t('paymentMonitor.steps.title')}
          sub={t('paymentMonitor.steps.hint')}
          onClick={() => paymentMonitorPages.push({ view: 'purchaseSteps' })}
        />
      </ListCard>
    </ConsoleSection>
  );
}

/** Quantidades no idioma da pessoa, com o plural do i18next. */
function useCounted() {
  const { t, i18n } = useTranslation();
  return (key: 'payments' | 'corrected' | 'cases' | 'toSee', count: number) =>
    t(`paymentMonitor.checks.${key}`, {
      count,
      total: new Intl.NumberFormat(i18n.language).format(count),
    });
}

function Today({ checks: { today, cases } }: { checks: PaymentChecks }) {
  const { t, i18n } = useTranslation();
  const counted = useCounted();
  const number = new Intl.NumberFormat(i18n.language);
  const title = t('paymentMonitor.checks.title');
  return (
    <>
      <ListCard label={title}>
        <CardRow
          leading={<CardRowIcon icon={GitCompare} />}
          title={title}
          sub={
            today
              ? [
                  capitalizeFirst(formatConsoleWhen(today.finishedAt, t, i18n.language)),
                  counted('payments', today.payments),
                ].join(t('common.listSeparator'))
              : t('paymentMonitor.checks.notToday')
          }
          aside={
            cases.length > 0 ? (
              <StatusText tone="warn">{counted('toSee', cases.length)}</StatusText>
            ) : (
              today && <StatusText tone="success">{t('paymentMonitor.checks.allGood')}</StatusText>
            )
          }
        />
      </ListCard>
      {today && (
        <ConsoleSection title={t('paymentMonitor.checks.today')}>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))] gap-2">
            <StatTile
              label={t('paymentMonitor.checks.checkedLabel')}
              value={number.format(today.payments)}
            />
            <StatTile
              label={t('paymentMonitor.checks.correctedLabel')}
              value={number.format(today.corrected)}
              hint={t('paymentMonitor.checks.correctedHint')}
            />
          </div>
        </ConsoleSection>
      )}
    </>
  );
}

function FoundCases({
  cases,
  onOpenCase,
}: {
  cases: PaymentCheckCase[];
  onOpenCase: (id: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const title = t('paymentMonitor.checks.forTeam');
  return (
    <ConsoleSection title={title}>
      <ListCard label={title}>
        {cases.map(({ id, topic, code, amountMinor }) => (
          <CardRow
            key={id}
            leading={<CardRowIcon icon={TriangleAlert} warn />}
            title={t(`paymentMonitor.found.${topic}.title`)}
            sub={[
              code,
              formatMoneyMinor(amountMinor, i18n.language),
              t(`paymentMonitor.found.${topic}.text`),
            ]
              .filter(Boolean)
              .join(t('common.listSeparator'))}
            aside={<StatusText tone="warn">{t('paymentMonitor.checks.becameCase')}</StatusText>}
            onClick={() => onOpenCase(id)}
          />
        ))}
      </ListCard>
    </ConsoleSection>
  );
}

function LastDays({
  days,
  hasToday,
  wide,
}: {
  days: PaymentCheckDay[];
  hasToday: boolean;
  wide: boolean;
}) {
  const { t, i18n } = useTranslation();
  const counted = useCounted();
  const title = t('paymentMonitor.checks.lastDays');
  // No primeiro dia a conferência de hoje já está acima: não há lista vazia a explicar.
  if (days.length === 0 && hasToday) return null;
  const result = ({ payments, corrected, casesOpened }: PaymentCheckDay) =>
    [
      counted('payments', payments),
      ...(corrected > 0 ? [counted('corrected', corrected)] : []),
      ...(casesOpened > 0 ? [counted('cases', casesOpened)] : []),
      ...(corrected + casesOpened === 0 ? [t('paymentMonitor.checks.allGood')] : []),
    ].join(t('common.listSeparator'));
  return (
    <ConsoleSection title={title} className={cn(wide && 'mt-0')}>
      {days.length === 0 ? (
        <ListEmpty message={t('paymentMonitor.checks.noDays')} />
      ) : (
        <ListCard label={title}>
          {days.map((day) => (
            <CardRow
              key={day.day}
              leading={<CardRowIcon icon={CircleCheck} />}
              // Meio-dia em Brasília: a data não cai no dia vizinho.
              title={formatBusinessDay(`${day.day}T15:00:00Z`, i18n.language)}
              sub={result(day)}
            />
          ))}
        </ListCard>
      )}
    </ConsoleSection>
  );
}
