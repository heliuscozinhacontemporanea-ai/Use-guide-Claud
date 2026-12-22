import { MessageSquare, Star } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUI } from '../../../../shared/stores/useUIStore';
import { cn } from '../../../../shared/utils/cn';
import { LetterAvatar } from '../../../../ui/components/LetterAvatar';
import { TextButton } from '../../../../ui/components/TextButton';
import { BUTTON_PRIMARY, BUTTON_SECONDARY, INPUT } from '../../../../ui/styles/controls';
import { respondToReviewUseCase } from '../../../reviews';
import type { PartnerReview } from '../../types/report';
import { formatReviewDate } from '../../utils/reviewDate';

interface PendingReviewCardProps {
  review: PartnerReview;
  onReplied: (reviewId: string, response: string) => void;
}

export function PendingReviewCard({ review, onReplied }: PendingReviewCardProps) {
  const { t, i18n } = useTranslation();
  const { showToast } = useUI();
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const cancel = () => {
    setReplying(false);
    setReplyText('');
  };

  const send = async () => {
    const response = replyText.trim();
    if (!response) return;
    setSending(true);
    try {
      await respondToReviewUseCase(review.id, response);
      onReplied(review.id, response);
      cancel();
    } catch (error: unknown) {
      // C2/B37: a resposta é pública e não aceita contato nem chave Pix.
      const contact = error instanceof Error && error.message === 'CONTACT_IN_TEXT';
      showToast(
        t(contact ? 'partnerSignup.errors.contactInText' : 'insights.reviews.replyError'),
        'error'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <article className="p-4 rounded-card bg-surface border border-line space-y-3">
      <div className="flex items-center gap-3">
        <LetterAvatar name={review.userName} />
        <div className="flex-1 min-w-0">
          <p className="text-body font-semibold text-ink break-words">{review.userName}</p>
          <div
            className="flex gap-0.5"
            role="img"
            aria-label={t('insights.reviews.rating', { rating: review.rating })}
          >
            {Array.from({ length: 5 }, (_, star) => (
              <Star
                key={star}
                size={14}
                aria-hidden="true"
                className={cn(star < review.rating ? 'text-star fill-current' : 'text-ink/30')}
              />
            ))}
          </div>
        </div>
        <span className="shrink-0 text-meta text-ink-muted">
          {formatReviewDate(review.createdAt, i18n.language)}
        </span>
      </div>
      <p className="text-body text-ink break-words">{review.comment}</p>

      {replying ? (
        <div className="space-y-3">
          <textarea
            value={replyText}
            onChange={(event) => setReplyText(event.target.value)}
            placeholder={t('insights.reviews.replyPlaceholder')}
            aria-label={t('insights.reviews.replyLabel', { name: review.userName })}
            className={cn(INPUT, 'h-24 py-2.5 resize-none')}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={send}
              disabled={sending || !replyText.trim()}
              className={cn(BUTTON_PRIMARY, 'flex-1 min-h-12')}
            >
              {t('insights.reviews.send')}
            </button>
            <button type="button" onClick={cancel} className={cn(BUTTON_SECONDARY, 'min-h-12')}>
              {t('insights.reviews.cancel')}
            </button>
          </div>
        </div>
      ) : (
        <TextButton tone="accent" onClick={() => setReplying(true)}>
          <MessageSquare size={16} aria-hidden="true" />
          {t('insights.reviews.reply')}
        </TextButton>
      )}
    </article>
  );
}
