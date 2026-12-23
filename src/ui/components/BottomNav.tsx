import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  activeTabOf,
  isPageInsideTab,
  NAVIGATION,
  type NavTab,
} from '../../shared/constants/navigation';
import { Z_INDEX } from '../../shared/constants/zIndex';
import { useLocalizedRouting } from '../../shared/hooks/useLocalizedRouting';
import type { RouteKey } from '../../shared/i18n';
import { cn } from '../../shared/utils/cn';
import { NAV_TAB_ICONS } from './navigationIcons';

interface BottomNavProps {
  /** Onde a aba estava (pílula e anúncio abertos), para voltar a esse lugar ao trocar de aba (P23). */
  rememberedPlace?: (tab: NavTab) => {
    routeKey: RouteKey;
    search: string;
    destinationSlug?: string;
    destinationsIndex?: boolean;
  } | null;
  /** Tocou na aba que já está ativa: leva ao topo e, se houver página aberta, volta à raiz (P23). */
  onReselect?: () => void;
}

/**
 * O nome cresce com a letra do sistema até ocupar a largura da aba, sem quebrar nem passar da borda: o
 * maior ("Experiências") tem cerca de 6,8 vezes o tamanho da letra. As medidas da barra são em px para a
 * letra a 200% não tirar o espaço das abas (P17, V14).
 */
const LABEL = 'text-[length:min(var(--text-caption),14.5cqi)] leading-tight whitespace-nowrap';

/** Barra inferior da D37: três abas fixas; cada categoria acende a aba a que pertence. */
export function BottomNav({ rememberedPlace, onReselect }: BottomNavProps) {
  const {
    routeKey,
    destinationSlug,
    isDestinationsIndex,
    pathFor,
    destinationPathFor,
    destinationsIndexPath,
  } = useLocalizedRouting();
  const { t } = useTranslation();
  const place = { routeKey, destinationSlug: destinationSlug ?? null, isDestinationsIndex };
  const activeTab = activeTabOf(place);
  const pageOpenInTab = isPageInsideTab(place);

  return (
    <nav
      aria-label={t('navigation.label')}
      style={{
        zIndex: Z_INDEX.bottomNav,
        bottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)',
      }}
      className="fixed left-1/2 -translate-x-1/2 w-full max-w-2xl px-[16px] flex justify-center pointer-events-none"
    >
      <div className="glassmorphism-vibrant rounded-full min-h-[64px] w-full max-w-sm px-[8px] flex items-center shadow-xl border-line pointer-events-auto">
        {NAVIGATION.map((item) => {
          const active = activeTab === item.tab;
          const Icon = NAV_TAB_ICONS[item.tab];
          const place = active ? null : rememberedPlace?.(item.tab);
          const to = place
            ? `${place.destinationSlug ? destinationPathFor(place.destinationSlug) : place.destinationsIndex ? destinationsIndexPath : pathFor(place.routeKey)}${place.search}`
            : pathFor(item.routeKey);
          return (
            <Link
              key={item.tab}
              to={to}
              aria-current={active ? 'page' : undefined}
              onClick={(event) => {
                // Com página aberta, o próprio link leva à raiz da aba (P23).
                if (!active || !onReselect || pageOpenInTab) return;
                event.preventDefault();
                onReselect();
              }}
              className={cn(
                'press @container flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-control focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none',
                active ? 'text-accent' : 'text-ink-muted hover:text-ink'
              )}
            >
              <Icon size={24} strokeWidth={active ? 2.5 : 2} aria-hidden="true" />
              <span className={cn(LABEL, active ? 'font-semibold' : 'font-medium')}>
                {t(item.translationKey)}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
