import { useTranslation } from 'react-i18next';
import { CardFavoriteToggle } from '../../domain/favorites';
import type { GuideItem } from '../../domain/guide';

/** ♡ do cartão de vitrine: favorites entra no cartão do guide por aqui (AGENTS.md §5.1). */
export function CardFavorite({ item }: { item: GuideItem }) {
  const { t } = useTranslation();
  return (
    <CardFavoriteToggle
      itemId={item.id}
      collectionName={item.category === 'event' ? 'events' : 'items'}
      itemTypeLabel={t(`listingDetail.typeLabel.${item.category}`)}
      partnerId={item.partnerId}
      itemDetails={{
        name: item.name,
        image: item.image,
        category: item.category,
        location: item.location,
        rating: item.rating,
        description: item.description,
      }}
    />
  );
}

export const renderCardFavorite = (item: GuideItem) => <CardFavorite item={item} />;
