import { Heart } from 'lucide-react';
import { type MotionValue, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUI } from '../../../shared/stores/useUIStore';
import { cn } from '../../../shared/utils/cn';
import { Popover } from '../../../ui/components/Popover';
import { BUTTON_PRIMARY } from '../../../ui/styles/controls';
import { useAuthContext } from '../../auth';
import { useFavorites } from '../hooks/useFavorites';
import type { FavoriteItemDetails } from '../types/favorite';

interface FavoriteButtonProps {
  itemId: string;
  collectionName: 'items' | 'events';
  itemTypeLabel: string;
  partnerId?: string;
  itemDetails?: FavoriteItemDetails;
  /** Sobre a foto do anúncio: o ícone fica mais discreto com a rolagem. */
  scrollY?: MotionValue<number>;
}

const FEEDBACK_MS = 2500;
const HEART_BUTTON =
  'press size-11 rounded-full flex items-center justify-center focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none';

/** ♡ do anúncio aberto: sem login, explica e oferece entrar. */
export function FavoriteButton({
  itemId,
  collectionName,
  itemTypeLabel,
  partnerId,
  itemDetails,
  scrollY,
}: FavoriteButtonProps) {
  const { t } = useTranslation();
  const { openLoginModal } = useUI();
  const { user } = useAuthContext();
  const { isFavorited, toggleFavorite } = useFavorites(itemId);
  const [justSaved, setJustSaved] = useState(false);
  const still = useMotionValue(0);
  const opacity = useTransform(scrollY ?? still, [0, 50], [0.8, 0.35]);

  useEffect(() => {
    if (!justSaved) return;
    const timer = setTimeout(() => setJustSaved(false), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [justSaved]);

  const heart = (
    <motion.span style={{ opacity: isFavorited ? 1 : opacity }} aria-hidden="true">
      <Heart
        size={24}
        className={cn(isFavorited ? 'fill-rose-500 text-rose-500' : 'text-on-fill')}
      />
    </motion.span>
  );

  if (!user) {
    return (
      <Popover
        side="top"
        align="start"
        className="w-64 bg-sheet space-y-3"
        trigger={
          <button type="button" aria-label={t('favorites.add')} className={HEART_BUTTON}>
            {heart}
          </button>
        }
      >
        <p className="text-control text-ink">{t('favorites.loginPrompt')}</p>
        <button type="button" onClick={openLoginModal} className={cn(BUTTON_PRIMARY, 'w-full')}>
          {t('favorites.loginAction')}
        </button>
      </Popover>
    );
  }

  const toggle = async () => {
    const saving = !isFavorited;
    await toggleFavorite({ collectionName, itemTypeLabel, partnerId, itemDetails });
    setJustSaved(saving);
  };

  return (
    <div className="relative flex items-center shrink-0">
      <button
        type="button"
        aria-pressed={isFavorited}
        aria-label={t(isFavorited ? 'favorites.remove' : 'favorites.add')}
        onClick={() => void toggle()}
        className={HEART_BUTTON}
      >
        {heart}
      </button>
      <span
        role="status"
        className="absolute left-full ml-2 rounded-full bg-black/55 text-meta font-semibold text-on-fill whitespace-nowrap backdrop-blur-md"
      >
        {/* A loja desfaz o ♡ se o servidor recusar; sem `isFavorited`, "Salvo" ficaria na tela. */}
        {justSaved && isFavorited && (
          <span className="block px-3 py-1.5">{t('favorites.saved')}</span>
        )}
      </span>
    </div>
  );
}
