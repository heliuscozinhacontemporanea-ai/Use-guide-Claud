import { Check, Star } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { usePlatformFees } from '../../../shared/hooks/usePlatformFees';
import { formatBusinessDateTime } from '../../../shared/utils/businessDateTime';
import { cn } from '../../../shared/utils/cn';
import { capitalizeFirst, optimizeImage } from '../../../shared/utils/formatters';
import { formatMoneyMinorCompact } from '../../../shared/utils/money';
import { VerifiedBadge } from '../../../ui/components/VerifiedBadge';
import {
  LISTING_CARD_ATTR,
  LISTING_PHOTO_ATTR,
  rememberTappedCard,
} from '../hooks/listingHeroOrigin';
import type { GuideItem } from '../types/guide';
import { listingPlaceName } from '../utils/listingPlace';
import { isListingSealVisible } from '../utils/listingSeal';
import { isNewListing } from '../utils/newListing';
import {
  cardBenefit,
  cardFullPrice,
  durationLabel,
  freeCancellationLabel,
} from '../utils/showcaseCardLines';

interface ShowcaseCardProps {
  item: GuideItem;
  onClick: () => void;
  /** Vaga paga (D11): sempre com "Patrocinado" no canto da foto (DESIGN.md §8, CDC art. 36). */
  sponsored?: boolean;
  /** Toque no "Patrocinado": abre a explicação, uma folha só para a lista inteira. */
  onSponsoredInfo?: () => void;
  /** ♡ do domínio favorites, montado em src/app. */
  favorite?: ReactNode;
  /** Primeira foto da tela (P7): sem `lazy` e com prioridade alta. */
  priority?: boolean;
  className?: string;
}

const PRICE_KEY = {
  person: 'explore.card.fromPricePerson',
  group: 'explore.card.fromPriceGroup',
  vehicle: 'explore.card.fromPriceVehicle',
  hour: 'explore.card.fromPriceHour',
  ticket: 'explore.card.fromPrice',
} as const;

/**
 * Cartão de vitrine (DESIGN.md §8, D37): foto 16:10 com ♡, título em até 2 linhas, nota e tipo, o
 * "a partir de" vindo do servidor e no máximo uma linha de benefício. A foto é de onde a capa do
 * anúncio cresce ao tocar.
 */
export function ShowcaseCard({
  item,
  onClick,
  sponsored = false,
  onSponsoredInfo,
  favorite,
  priority = false,
  className,
}: ShowcaseCardProps) {
  const { t, i18n } = useTranslation();
  const [imageError, setImageError] = useState(false);
  const typeLabel = capitalizeFirst(t(`listingDetail.typeLabel.${item.category}`), i18n.language);
  const summary = item.cardSummary;
  const rated = typeof item.rating === 'number' && item.rating > 0 && (item.reviewCount ?? 0) > 0;
  const now = new Date();
  const benefit = cardBenefit(item, now);
  const isNew = !rated && isNewListing(item, now);

  // Tipo e região sempre; nota ou "Novo" antes (2026-11-30).
  const meta = [
    typeLabel,
    listingPlaceName(item),
    item.category === 'event' && item.date
      ? formatBusinessDateTime(item.date, i18n.language, item.timeZone)
      : null,
    summary?.durationMinutes ? durationLabel(t, summary.durationMinutes) : null,
  ].filter(Boolean);

  return (
    <div className={cn('relative', className)}>
      <button
        type="button"
        {...{ [LISTING_CARD_ATTR]: item.id }}
        onClick={(event) => {
          rememberTappedCard(event.currentTarget);
          onClick();
        }}
        // Coluna a partir do topo: no carrossel o cartão estica até o mais alto, e o botão centralizava o
        // conteúdo na vertical, descendo a foto ~11 px nos mais baixos (print de 2026-11-30).
        // `items-stretch` explícito: o Safari dá `align-items: flex-start` ao <button> por padrão, e a
        // foto (sem conteúdo próprio, a imagem é absoluta) ficava com largura e altura zero (prints do
        // iPhone, 2026-11-30).
        className="press flex flex-col items-stretch w-full h-full text-left overflow-hidden rounded-card bg-surface border border-line select-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        <span
          {...{ [LISTING_PHOTO_ATTR]: '' }}
          className="relative block shrink-0 aspect-[16/10] overflow-hidden bg-ink/[0.06]"
        >
          {item.image && !imageError ? (
            <img
              src={optimizeImage(item.image, 800)}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'auto'}
              decoding="async"
              onError={() => setImageError(true)}
            />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="text-caption font-semibold text-ink-muted">{typeLabel}</span>
            </span>
          )}
        </span>
        <span className="flex flex-col gap-1 px-3.5 pt-3 pb-3.5">
          <span className="text-title font-semibold text-ink line-clamp-2">
            {item.name}
            {isListingSealVisible(item) && (
              <VerifiedBadge size="sm" className="ml-1.5 inline align-[-0.1em]" />
            )}
          </span>
          <span className="text-meta text-ink-muted tabular-nums">
            {rated && (
              <>
                <Star
                  size={13}
                  fill="currentColor"
                  className="inline text-star align-[-0.1em]"
                  aria-hidden="true"
                />{' '}
                <span className="font-semibold text-ink">
                  {new Intl.NumberFormat(i18n.language, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  }).format(item.rating ?? 0)}
                </span>{' '}
                ({item.reviewCount}){' · '}
              </>
            )}
            {isNew && `${t('explore.card.newListing')} · `}
            {meta.join(' · ')}
          </span>
          {summary && <PriceLine summary={summary} />}
          {benefit && (
            <span
              className={cn(
                'text-caption font-medium',
                benefit.kind === 'open'
                  ? 'text-success'
                  : 'text-success inline-flex items-center gap-1'
              )}
            >
              {benefit.kind === 'open' ? (
                <>
                  <span
                    aria-hidden="true"
                    className="inline-block size-1.5 rounded-full bg-success mr-1.5 align-middle"
                  />
                  {t('explore.card.openNow', { time: benefit.closesAt })}
                </>
              ) : (
                <>
                  <Check size={14} aria-hidden="true" />
                  {benefit.kind === 'cancellation'
                    ? freeCancellationLabel(t, benefit.hours)
                    : t('explore.card.breakfast')}
                </>
              )}
            </span>
          )}
        </span>
      </button>

      {sponsored && (
        <button
          type="button"
          onClick={onSponsoredInfo}
          className="absolute top-0 left-0 p-2.5 focus-visible:outline-none group"
        >
          <span className="inline-flex items-center h-6 px-2 rounded-full bg-black/70 text-caption font-semibold text-on-fill group-focus-visible:ring-2 group-focus-visible:ring-teal-400/50">
            {t('explore.card.sponsored')}
          </span>
        </button>
      )}
      {favorite && <div className="absolute top-1 right-1">{favorite}</div>}
    </div>
  );
}

/** Preço completo, com as taxas do dia (D57); sem a tabela, o cartão fica sem preço, nunca com um menor. */
function PriceLine({ summary }: { summary: NonNullable<GuideItem['cardSummary']> }) {
  const { t, i18n } = useTranslation();
  const { data: fees, loading } = usePlatformFees();
  if (summary.priceUnit === 'ticket' && summary.fromPriceMinor === 0) {
    return <span className="text-body text-ink-muted">{t('explore.card.freeEntry')}</span>;
  }
  const price = fees && cardFullPrice(summary, fees, i18n.language);
  // A linha guarda o lugar enquanto a tabela chega: o cartão não cresce depois de pintado.
  if (!price)
    return loading ? (
      <span aria-hidden="true" className="text-body">
        &nbsp;
      </span>
    ) : null;
  return (
    <span className="text-body text-ink-muted">
      <Trans
        i18nKey={PRICE_KEY[summary.priceUnit]}
        values={{ price: formatMoneyMinorCompact(price.totalMinor, i18n.language) }}
        components={{ b: <b className="font-bold text-ink" /> }}
      />{' '}
      <span className="text-caption">{t(`explore.card.priceWithFees.${price.method}`)}</span>
    </span>
  );
}
