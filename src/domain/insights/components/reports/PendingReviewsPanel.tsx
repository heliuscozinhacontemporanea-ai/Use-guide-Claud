import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ListEmpty } from '../../../../ui/components/ListState';
import { TextButton } from '../../../../ui/components/TextButton';
import type { PartnerReview } from '../../types/report';
import { PendingReviewCard } from './PendingReviewCard';

const PENDING_PREVIEW_COUNT = 3;

interface PendingReviewsPanelProps {
  reviews: PartnerReview[];
  onReplied: (reviewId: string, response: string) => void;
  /** Total contado no servidor; sem ele, conta só as avaliações carregadas. */
  pendingTotal?: number;
}

export function PendingReviewsPanel({
  reviews,
  onReplied,
  pendingTotal,
}: PendingReviewsPanelProps) {
  const { t } = useTranslation();
  const [showAll, setShowAll] = useState(false);
  const pending = reviews.filter((review) => !review.partnerResponse);
  const visible = showAll ? pending : pending.slice(0, PENDING_PREVIEW_COUNT);
  const total = pendingTotal ?? pending.length;

  return (
    <section className="space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-title font-semibold text-ink">{t('insights.reviews.title')}</h3>
          {total > 0 && (
            <p className="text-meta text-ink-muted">
              {t('insights.reviews.waiting', { count: total })}
            </p>
          )}
        </div>
        {pending.length > PENDING_PREVIEW_COUNT && (
          <TextButton
            tone="accent"
            onClick={() => setShowAll((prev) => !prev)}
            aria-expanded={showAll}
            className="shrink-0"
          >
            {showAll ? t('insights.reviews.showLess') : t('insights.reviews.showAll')}
          </TextButton>
        )}
      </div>

      {visible.length > 0 ? (
        visible.map((review) => (
          <PendingReviewCard key={review.id} review={review} onReplied={onReplied} />
        ))
      ) : (
        <ListEmpty message={t('insights.reviews.none')} />
      )}
    </section>
  );
}
