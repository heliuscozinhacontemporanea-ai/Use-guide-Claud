import { Check } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getUserInitials } from '../../../shared/utils/formatters';
import type { FirestoreReview } from '../types/review';
import { StarRating } from './StarRating';

interface ReviewCardProps {
  userName: string;
  /** Foto do perfil público de quem avaliou, copiada na hora da avaliação. */
  userPhoto?: string | null;
  rating: number;
  comment: string;
  createdAt: FirestoreReview['createdAt'];
  partnerResponse?: string | null;
  verified?: boolean;
}

function toDate(value: FirestoreReview['createdAt'] | { toDate?: () => Date }): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'object' && typeof value.toDate === 'function') return value.toDate();
  const date = new Date(value as string | number);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Quadrado arredondado (DESIGN.md P5); sem foto, ou se ela não abrir, as iniciais do nome. */
function ReviewerAvatar({ name, photo }: { name: string; photo?: string | null }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      aria-hidden="true"
      className="w-10 h-10 shrink-0 rounded-control overflow-hidden bg-accent-soft text-accent flex items-center justify-center text-control font-bold"
    >
      {photo && !failed ? (
        <img
          src={photo}
          alt=""
          width={40}
          height={40}
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        getUserInitials(name)
      )}
    </span>
  );
}

/** Avaliação no anúncio: foto e nome, selo de experiência verificada, mês, estrelas, texto e resposta. */
export function ReviewCard({
  userName,
  userPhoto,
  rating,
  comment,
  createdAt,
  partnerResponse,
  verified,
}: ReviewCardProps) {
  const { t, i18n } = useTranslation();
  const date = toDate(createdAt);
  return (
    <article className="rounded-card bg-surface border border-line p-4 space-y-2">
      <div className="flex items-center gap-3">
        <ReviewerAvatar name={userName} photo={userPhoto} />
        <div className="flex-1 min-w-0 flex items-start justify-between gap-3">
          <p className="min-w-0 text-body font-semibold text-ink break-words">
            {userName}
            {verified && (
              <span className="ml-2 inline-flex items-center gap-1 text-meta font-medium text-success">
                <Check size={14} aria-hidden="true" />
                {t('reviewsUi.verified')}
              </span>
            )}
          </p>
          {date && (
            <span className="shrink-0 text-meta text-ink-muted">
              {new Intl.DateTimeFormat(i18n.language, { month: 'short', year: 'numeric' }).format(
                date
              )}
            </span>
          )}
        </div>
      </div>
      <StarRating rating={rating} size={15} />
      <p className="text-body text-ink break-words">{comment}</p>
      {partnerResponse && (
        <p className="mt-2 pl-3 border-l-2 border-line text-body text-ink-muted break-words">
          <span className="font-semibold text-ink">{t('reviewsUi.partnerReply')}</span>{' '}
          {partnerResponse}
        </p>
      )}
    </article>
  );
}
