import { type MotionValue, motion, useReducedMotion, useTransform } from 'motion/react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { type Location, NavigationType, UNSAFE_LocationContext } from 'react-router-dom';
import { pageTitleKey } from '../../shared/constants/navigation';
import { useLocalizedRouting } from '../../shared/hooks/useLocalizedRouting';
import { InstantPageSwapContext } from '../../ui/layouts/PageLayout';
import { ScreenTitle } from '../../ui/layouts/ScreenTitle';
import { RECEDE_SHIFT } from '../../ui/motion/tokens';
import { AppRoutes } from '../routes/AppRoutes';
import { PageFrame } from './PageFrame';

const noop = () => undefined;

function UnderlayTitle() {
  const { t } = useTranslation();
  const { routeKey, isDestinationsIndex } = useLocalizedRouting();
  const titleKey = pageTitleKey({ routeKey, isDestinationsIndex });
  return titleKey ? <ScreenTitle>{t(titleKey)}</ScreenTitle> : null;
}

/**
 * A tela de trás durante o arraste de voltar (DESIGN.md P18 e §9.1): desenhada no endereço dela, na
 * rolagem em que a pessoa a deixou, recuada 26% e com o véu `recede`, que somem enquanto a página sai.
 * Fica fora do toque e do leitor de tela.
 */
export function TabPageUnderlay({
  pathname,
  search,
  scrollTop,
  offset,
}: {
  pathname: string;
  search: string;
  scrollTop: number;
  offset: MotionValue<number>;
}) {
  const reduced = useReducedMotion();
  const location = useMemo<Location>(
    () => ({ pathname, search, hash: '', state: null, key: 'swipe-back' }),
    [pathname, search]
  );
  // A tela de trás lê o próprio endereço (pílulas, título, links), não o da página que está saindo.
  const locationContext = useMemo(
    () => ({ location, navigationType: NavigationType.Pop }),
    [location]
  );
  const x = useTransform(offset, (q) => (reduced ? '0%' : `${-RECEDE_SHIFT * 100 * (1 - q)}%`));
  const veil = useTransform(offset, (q) => 1 - q);

  return (
    <motion.div
      aria-hidden="true"
      inert
      style={{ x }}
      className="pointer-events-none absolute inset-0 overflow-hidden bg-app will-change-transform"
    >
      <UNSAFE_LocationContext.Provider value={locationContext}>
        <InstantPageSwapContext.Provider value>
          <div style={{ transform: `translateY(${-scrollTop}px)` }}>
            <PageFrame>
              <UnderlayTitle />
              <AppRoutes location={location} onSelectItem={noop} onOpenSearch={noop} />
            </PageFrame>
          </div>
        </InstantPageSwapContext.Provider>
      </UNSAFE_LocationContext.Provider>
      <motion.div style={{ opacity: veil }} className="absolute inset-0 bg-recede" />
    </motion.div>
  );
}
