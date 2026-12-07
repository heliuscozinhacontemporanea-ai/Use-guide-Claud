import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '../../../../ui/components/ErrorState';
import { Skeleton } from '../../../../ui/components/Skeleton';
import { DelayedFallback } from '../../../../ui/lazy/DelayedFallback';
import type { GuideItem } from '../../types/guide';
import { SectionTitle } from '../SectionTitle';
import { ShowcaseCard } from '../ShowcaseCard';

interface ExploreSectionProps {
  title: string;
  /** Sem "Ver todos" quando a seção não tem página própria ("Em destaque"). */
  onSeeAll?: () => void;
  seeAllGender?: 'female';
  items: GuideItem[];
  featuredIds: ReadonlySet<string>;
  loading: boolean;
  /** Chave de tradução do erro do catálogo. */
  error: string | null;
  onRetry: () => void;
  onSelectItem: (item: GuideItem) => void;
  onSponsoredInfo: () => void;
  renderFavorite?: (item: GuideItem) => ReactNode;
  /** A primeira seção da tela traz a foto da primeira dobra (P7). */
  priority?: boolean;
}

/** Carrossel de uma categoria na Explorar: cartões de vitrine e vagas pagas espaçadas (D11, §8). */
export function ExploreSection({
  title,
  onSeeAll,
  seeAllGender,
  items,
  featuredIds,
  loading,
  error,
  onRetry,
  onSelectItem,
  onSponsoredInfo,
  renderFavorite,
  priority = false,
}: ExploreSectionProps) {
  const { t } = useTranslation();
  // Seção sem nada não aparece; só o carregamento e o erro ocupam lugar.
  if (!loading && !error && items.length === 0) return null;
  return (
    <section className="space-y-2">
      <SectionTitle title={title} onSeeAll={onSeeAll} seeAllGender={seeAllGender} />
      <div className="px-4 flex gap-3 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory scroll-px-4">
        {error ? (
          <ErrorState message={t(error)} onRetry={onRetry} />
        ) : loading ? (
          <DelayedFallback>
            {[1, 2].map((i) => (
              <Skeleton key={i} className="w-[280px] shrink-0 aspect-[16/14] rounded-card" />
            ))}
          </DelayedFallback>
        ) : (
          items.map((item, index) => (
            <ShowcaseCard
              key={item.id}
              item={item}
              className="w-[280px] shrink-0 snap-start"
              priority={priority && index === 0}
              onClick={() => onSelectItem(item)}
              sponsored={featuredIds.has(item.id)}
              onSponsoredInfo={onSponsoredInfo}
              favorite={renderFavorite?.(item)}
            />
          ))
        )}
      </div>
    </section>
  );
}
