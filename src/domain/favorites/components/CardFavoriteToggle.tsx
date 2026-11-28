import { Heart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuthContext } from '../../auth';
import { useUI } from '../../../shared/stores/useUIStore';
import { cn } from '../../../shared/utils/cn';
import { useFavorites } from '../hooks/useFavorites';
import type { FavoriteItemDetails } from '../types/favorite';

interface CardFavoriteToggleProps {
  itemId: string;
  collectionName: 'items' | 'events';
  itemTypeLabel: string;
  partnerId?: string;
  itemDetails?: FavoriteItemDetails;
}

/** ♡ sobre a foto do cartão de vitrine (DESIGN.md §8): toque de 44 px; sem login, abre o acesso. */
export function CardFavoriteToggle({
  itemId,
  collectionName,
  itemTypeLabel,
  partnerId,
  itemDetails,
}: CardFavoriteToggleProps) {
  const { t } = useTranslation();
  const { user } = useAuthContext();
  const { openLoginModal } = useUI();
  const { isFavorited, toggleFavorite } = useFavorites(itemId);

  return (
    <button
      type="button"
      aria-pressed={isFavorited}
      aria-label={t(isFavorited ? 'favorites.remove' : 'favorites.add')}
      onClick={() => {
        if (!user) {
          openLoginModal();
          return;
        }
        void toggleFavorite({ collectionName, itemTypeLabel, partnerId, itemDetails });
      }}
      className="press size-11 flex items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
    >
      <span className="size-[34px] rounded-full bg-black/45 flex items-center justify-center">
        <Heart
          size={18}
          aria-hidden="true"
          className={cn(isFavorited ? 'fill-rose-500 text-rose-500' : 'text-on-fill')}
        />
      </span>
    </button>
  );
}
