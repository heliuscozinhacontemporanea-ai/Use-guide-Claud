import { AnimatePresence, motion, useTransform } from 'motion/react';
import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Location } from 'react-router-dom';
import type { GuideItem } from '../../domain/guide';
import { cn } from '../../shared/utils/cn';
import { InstantPageSwapContext } from '../../ui/layouts/PageLayout';
import { ScreenTitle } from '../../ui/layouts/ScreenTitle';
import { AppRoutes } from '../routes/AppRoutes';
import { PageFrame } from './PageFrame';
import type { SwipeBack } from './useSwipeBack';

/**
 * A página do endereço atual. Enquanto volta arrastando (P18), ela segue o dedo por cima da tela de
 * trás; parada, fica sem `transform`, para não mudar a referência do que é `fixed` dentro dela.
 */
export function RoutedPage({
  location,
  pageKey,
  titleKey,
  bare,
  inert,
  swipe,
  tabSwitch,
  onSelectItem,
  onOpenSearch,
  onPageMount,
}: {
  location: Location;
  pageKey: string;
  titleKey: string | null;
  /** Sem o espaço do topo principal (página de ação da conta). */
  bare: boolean;
  /** Atrás do anúncio aberto: fora do toque, do Tab e do leitor de tela. */
  inert: boolean;
  swipe: SwipeBack;
  /** Veio de outra aba da barra inferior: troca na hora (DESIGN.md §9.1). */
  tabSwitch: boolean;
  onSelectItem: (item: GuideItem) => void;
  onOpenSearch: () => void;
  /** A página nova montou, depois de a anterior terminar de sair. */
  onPageMount: () => void;
}) {
  const { t } = useTranslation();
  const transform = useTransform(swipe.offset, (q) =>
    q === 0 ? 'none' : `translateX(${q * 100}%)`
  );
  const moving = swipe.phase !== 'idle';
  // Só a página em que o arraste começou segue o dedo; a que entra no lugar dela já nasce parada.
  const draggedKey = useRef<string | null>(null);
  if (!moving) draggedKey.current = null;
  else if (draggedKey.current === null) draggedKey.current = pageKey;
  const follows = moving && draggedKey.current === pageKey;

  return (
    <InstantPageSwapContext.Provider value={swipe.phase === 'leaving' || tabSwitch}>
      <AnimatePresence mode="wait">
        <motion.div
          key={pageKey}
          inert={inert || undefined}
          style={follows ? { transform, opacity: swipe.fade } : undefined}
          className={cn(
            'min-h-full w-full bg-app',
            follows && 'shadow-[-8px_0_24px_rgba(0,0,0,0.12)]'
          )}
        >
          <PageMounted onMount={onPageMount} />
          <PageFrame bare={bare}>
            {titleKey && <ScreenTitle>{t(titleKey)}</ScreenTitle>}
            <AppRoutes
              location={location}
              onSelectItem={onSelectItem}
              onOpenSearch={onOpenSearch}
            />
          </PageFrame>
        </motion.div>
      </AnimatePresence>
    </InstantPageSwapContext.Provider>
  );
}

/** Avisa antes da primeira pintura que a página montou (a rolagem guardada volta sem piscar). */
function PageMounted({ onMount }: { onMount: () => void }) {
  useLayoutEffect(() => {
    onMount();
  }, [onMount]);
  return null;
}
