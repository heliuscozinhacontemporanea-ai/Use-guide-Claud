import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDate, formatBusinessDay } from '../../../../shared/utils/businessDateTime';
import { cn } from '../../../../shared/utils/cn';
import { formatMoneyMinorCompact } from '../../../../shared/utils/money';
import { usePanelItemTime, usePanelTimeZone } from '../../hooks/panelTimeZone';
import type { PartnerTodayItem } from '../../types/partnerHome';
import { serviceInProgress } from '../../utils/agoraCards';
import type { PartnerCardData } from '../../utils/partnerHomeCardData';

const VALUE = 'text-heading font-bold text-ink truncate';
const SUB = 'text-meta text-ink-muted';

function percent(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

function Body({
  data,
  labelFor,
  manyEstablishments,
}: {
  data: PartnerCardData;
  labelFor: (item: PartnerTodayItem) => string | null;
  manyEstablishments: boolean;
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { timeZone } = usePanelTimeZone();
  const itemTime = usePanelItemTime(lang);
  switch (data.id) {
    case 'today':
      return data.items.length === 0 ? (
        <p className={SUB}>{t('partnerPanel.home.todayEmpty')}</p>
      ) : (
        <ul className="space-y-3">
          {data.items.slice(0, 4).map((item) => {
            const label = labelFor(item);
            return (
              <li key={`${item.kind}-${item.id}`} className="text-control">
                <span className="block text-ink font-semibold truncate">
                  {itemTime(item, item.startsAt)} · {item.title}
                </span>
                <span className="flex items-center justify-between gap-3">
                  <TodayStatus item={item} />
                  {label && (
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-ink/[0.07] text-caption font-semibold text-ink-muted">
                      {label}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      );
    case 'sales_today':
      return (
        <>
          <p className={VALUE}>{formatMoneyMinorCompact(data.amountMinor, lang)}</p>
          <p className={SUB}>
            {manyEstablishments
              ? t('partnerPanel.cards.sales_today.inEstablishments', { count: data.establishments })
              : t('partnerPanel.home.salesCount', { count: data.count })}
          </p>
        </>
      );
    case 'next_payout':
      return data.payout ? (
        <>
          <p className={VALUE}>{formatMoneyMinorCompact(data.payout.amountMinor, lang)}</p>
          <p className={SUB}>
            {data.payout.accounts > 1
              ? t('partnerPanel.cards.next_payout.inAccounts', { count: data.payout.accounts })
              : t('partnerPanel.home.nextPayoutOn', {
                  date: formatBusinessDay(data.payout.expectedAt, lang, timeZone),
                })}
          </p>
        </>
      ) : (
        <p className={SUB}>{t('partnerPanel.home.noPayout')}</p>
      );
    case 'next_event': {
      const { session } = data;
      const value = percent(session.sold, session.capacity);
      return (
        <>
          <div
            role="progressbar"
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t('partnerPanel.cards.next_event.title')}
            className="h-2 rounded-full bg-ink/10 overflow-hidden mb-2"
          >
            <div className="h-full bg-teal-400" style={{ width: `${value}%` }} />
          </div>
          <p className="text-control text-ink">
            {t('partnerPanel.cards.next_event.sold', {
              sold: session.sold,
              capacity: session.capacity,
            })}
            {session.courtesies > 0 &&
              ` · ${t('courtesy.sessionGuests', { count: session.courtesies })}`}
          </p>
        </>
      );
    }
    case 'promoters':
      return (
        <>
          <ul className="space-y-1.5 mb-2">
            {data.promoters.top.map((row, index) => (
              <li
                key={row.username ?? index}
                className="flex items-center justify-between gap-3 text-control"
              >
                <span className="min-w-0 truncate text-ink font-semibold">
                  {row.username ? `@${row.username}` : t('promoters.tab')}
                </span>
                <span className="shrink-0 text-ink-muted">
                  {t('promoters.soldTickets', { count: row.tickets })} ·{' '}
                  {formatMoneyMinorCompact(row.owedMinor, lang)}
                </span>
              </li>
            ))}
          </ul>
          <p className={SUB}>
            {t('partnerPanel.cards.promoters.owed', {
              amount: formatMoneyMinorCompact(data.promoters.owedMinor, lang),
              event: data.promoters.title,
            })}
          </p>
        </>
      );
    case 'guests': {
      const { session, phase } = data;
      if (phase === 'before') {
        return (
          <>
            <p className={VALUE}>{session.courtesies}</p>
            <p className={SUB}>
              {session.title} ·{' '}
              {formatBusinessDate(
                session.startsAt,
                lang,
                { weekday: 'short', hour: '2-digit', minute: '2-digit' },
                timeZone
              )}
            </p>
          </>
        );
      }
      return (
        <>
          <p className={VALUE}>
            {t('partnerPanel.cards.guests.enteredOf', {
              entered: session.entered,
              total: session.courtesies,
            })}
          </p>
          {phase === 'open' ? (
            <>
              <p className="text-meta font-semibold text-success">
                {t('partnerPanel.cards.guests.enteredNow')}
              </p>
              <span
                className="block h-1.5 rounded-full bg-ink/10 overflow-hidden"
                aria-hidden="true"
              >
                <span
                  className="block h-full rounded-full bg-accent"
                  style={{ width: `${percent(session.entered, session.courtesies)}%` }}
                />
              </span>
              <p className={cn(SUB, 'truncate')}>{session.title}</p>
            </>
          ) : (
            <p className={SUB}>
              {t('partnerPanel.cards.guests.enteredAfter', { title: session.title })}
            </p>
          )}
        </>
      );
    }
    case 'reviews':
      return (
        <>
          <p className={VALUE}>
            {new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(data.rating)} ★
          </p>
          <p className={SUB}>
            {data.unanswered > 0
              ? t('partnerPanel.cards.reviews.unanswered', { count: data.unanswered })
              : t('partnerPanel.cards.reviews.count', { count: data.count })}
          </p>
        </>
      );
    case 'week_bookings':
      return (
        <>
          <p className={VALUE}>{data.sold}</p>
          <p className={SUB}>
            {t('partnerPanel.cards.week_bookings.occupancy', {
              percent: percent(data.sold, data.capacity),
            })}
          </p>
        </>
      );
    case 'plan_seal':
      return (
        <>
          <p className="text-body font-semibold text-ink truncate">{data.name}</p>
          <p className={SUB}>
            {data.until
              ? t('partnerPanel.cards.plan_seal.until', {
                  date: formatBusinessDay(data.until, lang, timeZone),
                })
              : t('partnerPanel.cards.plan_seal.none')}
          </p>
        </>
      );
    case 'week_occupancy':
      return (
        <div className="flex items-end gap-2 h-20" aria-hidden="true">
          {data.days.map((day) => (
            <div key={day.date} className="flex-1 flex flex-col items-center gap-1 h-full">
              <div className="flex-1 w-full flex items-end">
                <div
                  className="w-full rounded-t-md bg-teal-400"
                  style={{ height: `${Math.max(4, percent(day.sold, day.capacity))}%` }}
                />
              </div>
              <span className="text-caption text-ink-muted">
                {formatBusinessDate(day.date, lang, { weekday: 'narrow' }, timeZone)}
              </span>
            </div>
          ))}
        </div>
      );
    case 'month_sales': {
      const diff =
        data.previousMinor > 0 ? percent(data.currentMinor, data.previousMinor) - 100 : null;
      return (
        <>
          <p className={VALUE}>{formatMoneyMinorCompact(data.currentMinor, lang)}</p>
          <p className={SUB}>
            {diff === null
              ? t('partnerPanel.cards.month_sales.noCompare')
              : t('partnerPanel.cards.month_sales.compare', {
                  percent: `${diff > 0 ? '+' : ''}${diff}`,
                })}
          </p>
        </>
      );
    }
    case 'promo_codes': {
      const { summary } = data;
      const alert = summary.alert;
      return (
        <>
          <p className={VALUE}>
            {t('partnerPanel.cards.promo_codes.active', { count: summary.active })}
          </p>
          <p className={SUB}>
            {t('partnerPanel.cards.promo_codes.weekUses', { count: summary.weekUses })}
          </p>
          {summary.top && (
            <p className={cn(SUB, 'truncate')}>
              {t('partnerPanel.cards.promo_codes.top', {
                code: summary.top.code,
                count: summary.top.uses,
              })}
            </p>
          )}
          {alert && (
            <p className="mt-1 text-meta font-semibold text-warn truncate">
              {alert.kind === 'ending'
                ? t('partnerPanel.cards.promo_codes.ending', {
                    code: alert.code,
                    when: formatBusinessDay(alert.endsAt, lang, timeZone),
                  })
                : t('partnerPanel.cards.promo_codes.runningOut', alert)}
            </p>
          )}
        </>
      );
    }
  }
}

/** Segunda linha do Hoje: quem já usou o código, o total de pessoas ou o vendido e a portaria. */
function TodayStatus({ item }: { item: PartnerTodayItem }) {
  const { t } = useTranslation();
  if (item.kind === 'session') {
    return (
      <span className="min-w-0 text-ink-muted">
        {t('partnerPanel.home.sold', { sold: item.sold, capacity: item.capacity })} ·{' '}
        <span className="text-accent font-semibold">{t('partnerPanel.home.gate')}</span>
      </span>
    );
  }
  return (
    <span className="min-w-0 text-ink-muted">
      {item.checkedIn
        ? t('partnerPanel.home.arrived', { checkedIn: item.checkedIn, sold: item.sold })
        : t('partnerPanel.home.people', { count: item.sold })}
      {serviceInProgress(item, Date.now()) && (
        <>
          {' · '}
          <span className="font-semibold text-success">{t('partnerPanel.agenda.ongoing')}</span>
        </>
      )}
    </span>
  );
}

/** Um cartão do Início; o toque abre a aba do assunto (seção 6.1 da proposta). */
export function PartnerHomeCard({
  data,
  onOpen,
  labelFor,
  manyEstablishments,
}: {
  data: PartnerCardData;
  onOpen?: () => void;
  labelFor: (item: PartnerTodayItem) => string | null;
  manyEstablishments: boolean;
}) {
  const { t } = useTranslation();
  const title =
    data.id === 'next_event'
      ? data.session.title
      : data.id === 'next_payout' && data.payout && data.payout.accounts > 1
        ? t('partnerPanel.cards.next_payout.titleMany')
        : t(`partnerPanel.cards.${data.id}.title`);
  const body = (
    <>
      <span className={cn('flex items-center gap-2 mb-2', !onOpen && 'pr-9')}>
        <span className="flex-1 min-w-0 text-meta font-semibold text-ink-muted line-clamp-2">
          {title}
        </span>
        {onOpen && (
          <ChevronRight size={16} className="text-ink-subtle shrink-0" aria-hidden="true" />
        )}
      </span>
      <Body data={data} labelFor={labelFor} manyEstablishments={manyEstablishments} />
    </>
  );
  const box = 'w-full h-full min-w-0 rounded-card bg-surface border border-line p-4 text-left';
  // Sem `onOpen` é o cartão no modo Personalizar: não navega.
  if (!onOpen) return <div className={box}>{body}</div>;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(box, 'press focus-visible:ring-2 focus-visible:ring-teal-400/50')}
    >
      {body}
    </button>
  );
}

export function cardSpan(large: boolean) {
  return large ? 'col-span-2' : 'col-span-2 min-[360px]:col-span-1';
}
