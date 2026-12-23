import { CalendarClock, Hourglass, ListChecks } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isDeviceInOtherZone } from '../../../../../shared/utils/placeTime';
import { ListError, ListLoading } from '../../../../../ui/components/ListState';
import { StatTile } from '../../../../../ui/components/StatTile';
import { LG_MEDIA_QUERY, useMediaQuery } from '../../../../../ui/hooks/useMediaQuery';
import { useStaffReview } from '../../../hooks/useStaffTeamData';
import type { ConsoleMe, StaffReviewView } from '../../../types/staffConsole';
import {
  formatReviewCloseDay,
  formatReviewMonth,
  formatReviewMonthShort,
  reviewCounts,
} from '../../../utils/staffReviewText';
import { ConsoleFormError } from '../../../../../ui/console/ConsoleFormError';
import { StaffEmptyState } from '../../layout/StaffEmptyState';
import { ConsoleNote } from '../../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../../ui/console/ConsoleScreen';
import { StaffReviewList } from './StaffReviewList';
import { StaffReviewTable } from './StaffReviewTable';
import { inOrder, pendingFirst } from './staffReviewOrder';
import { useStaffReviewActions } from './useStaffReviewActions';

/**
 * EQ11 (PC no computador): a revisão trimestral dos grupos que a pessoa cuida (D45). O servidor manda só
 * quem ela pode revisar, sem as concessões dela mesma; o que ninguém revisar termina sozinho no fim.
 */
export function StaffReviewPage({ me }: { me: ConsoleMe }) {
  const { t } = useTranslation();
  const review = useStaffReview(me);
  if (review.data) return <Review me={me} view={review.data} />;
  return (
    <ConsoleScreen>
      {review.loading ? (
        <ListLoading label={t('common.loading')} />
      ) : (
        <ListError
          message={t(`errors.${review.error ?? 'INTERNAL_ERROR'}`, {
            defaultValue: t('errors.INTERNAL_ERROR'),
          })}
          onRetry={review.retry}
        />
      )}
    </ConsoleScreen>
  );
}

function Review({ me, view }: { me: ConsoleMe; view: StaffReviewView }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const wide = useMediaQuery(LG_MEDIA_QUERY);
  const actions = useStaffReviewActions(me);
  // As pendentes primeiro, na ordem de quando a tela abriu; manter não reordena a lista.
  const [order] = useState(() => pendingFirst(view.items).map((item) => item.grantId));
  const { cycle } = view;
  const items = inOrder(view.items, order);

  if (!cycle) {
    return (
      <ConsoleScreen>
        <StaffEmptyState
          icon={CalendarClock}
          title={t('review.closedTitle')}
          body={t('review.closedBody', { month: formatReviewMonthShort(view.nextOpensAt, locale) })}
        />
      </ConsoleScreen>
    );
  }

  const day = formatReviewCloseDay(cycle.closesAt, locale);
  const { done, total, left } = reviewCounts(items);
  const progress =
    left === 0
      ? t('review.progressDone', { total })
      : t('review.progress', { done, total, count: left });
  const period = t('review.period', { month: formatReviewMonth(cycle.opensAt, locale), day });
  const otherZone = isDeviceInOtherZone(undefined, cycle.closesAt);

  const meter = total > 0 && (
    <div
      role="progressbar"
      aria-label={progress}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"
    >
      <div
        className="h-full w-full origin-left rounded-full bg-accent transition-transform duration-300"
        style={{ transform: `scaleX(${done / total})` }}
      />
    </div>
  );
  const rule = (
    <div className="mt-4">
      <ConsoleNote icon={Hourglass}>{t('review.rule', { day })}</ConsoleNote>
    </div>
  );
  const list =
    items.length === 0 ? (
      <div className="mt-6">
        <StaffEmptyState
          icon={ListChecks}
          title={t('review.emptyTitle')}
          body={t('review.emptyBody')}
        />
      </div>
    ) : wide ? (
      <StaffReviewTable items={items} actions={actions} />
    ) : (
      <StaffReviewList items={items} actions={actions} />
    );

  return (
    <ConsoleScreen wide>
      <p className="text-meta text-ink-muted break-words">
        {otherZone ? `${period} ${t('common.brasilia')}` : period}
      </p>
      <p className="sr-only" aria-live="polite">
        {actions.announcement}
      </p>
      {wide ? (
        <div className="mt-4 grid grid-cols-[320px_1fr] gap-8">
          <div>
            <StatTile
              label={t('review.doneStat')}
              value={t('review.doneValue', { done, total })}
              hint={left > 0 ? t('review.left', { count: left }) : undefined}
            />
            {meter}
            {rule}
            <ConsoleFormError code={actions.error} />
          </div>
          <div className="min-w-0">{list}</div>
        </div>
      ) : (
        <>
          {meter}
          <p className="mt-1.5 text-caption text-ink-muted">{progress}</p>
          {rule}
          <ConsoleFormError code={actions.error} />
          {list}
        </>
      )}
    </ConsoleScreen>
  );
}
