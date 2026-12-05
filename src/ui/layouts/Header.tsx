import { Handshake, Search, User as UserIcon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Z_INDEX } from '../../shared/constants/zIndex';
import { cn } from '../../shared/utils/cn';
import { BackButton } from '../components/BackButton';
import { FADE, SPRING } from '../motion/tokens';

interface HeaderProps {
  onSearchClick: () => void;
  isMenuOpen: boolean;
  onMenuToggle: () => void;
  /** A página rolou: o topo vira barra fixa com vidro (§5.1). */
  isScrolled?: boolean;
  /** Nome da tela, que aparece no meio da barra quando o título grande sai de vista (D37). */
  title?: string | null;
  /** O título grande saiu de vista. */
  showTitle?: boolean;
  onAdminOpen?: () => void;
  /** Toque, mouse por cima ou foco no atalho do painel: começa a carregar antes de abrir (P12). */
  onAdminIntent?: () => void;
  isAdmin?: boolean;
  isPartner?: boolean;
  /** Quem está logado, montado em src/app (o design system não conhece domínios). */
  account?: { photoURL: string | null; displayName: string | null; email: string | null } | null;
  /** Sininho de notificações, montado em src/app (o design system não conhece domínios). */
  notificationSlot?: ReactNode;
  /** Página aberta dentro da aba (P18, opção A do d22): só o `<` à esquerda, no lugar do Perfil e do painel. */
  onBack?: () => void;
  /** A busca em pílula está à vista logo abaixo (Explorar): a lupa só volta quando ela passa por baixo. */
  hideSearch?: boolean;
}

const ICON_BUTTON =
  'press relative w-11 h-11 rounded-control flex items-center justify-center text-ink focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none';

// A visibilidade troca no fim do esmaecido ao sumir e no começo ao aparecer.
const SEARCH_FADE = {
  transition: `opacity ${FADE.duration}s ease-out, visibility ${FADE.duration}s`,
} as const;

/**
 * Topo principal (DESIGN.md §8, D37): Perfil e atalho do painel à esquerda, busca e avisos à direita,
 * todos ícones de 24 px sem fundo. O título grande fica na página; ao rolar, o topo vira barra com
 * vidro e o nome da tela aparece no meio.
 */
export function Header({
  onSearchClick,
  isMenuOpen,
  onMenuToggle,
  isScrolled = false,
  title = null,
  showTitle = false,
  onAdminOpen,
  onAdminIntent,
  isAdmin = false,
  isPartner = false,
  account = null,
  notificationSlot,
  onBack,
  hideSearch = false,
}: HeaderProps) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const showPanel = Boolean(account) && (isAdmin || isPartner);

  return (
    <header
      style={{ zIndex: Z_INDEX.header }}
      className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-2xl px-2 pt-[env(safe-area-inset-top)]"
    >
      <div
        aria-hidden="true"
        className={cn(
          'absolute inset-0 -z-10 pointer-events-none transition-opacity duration-200 ease-out',
          isScrolled ? 'glassmorphism-vibrant border-b border-line opacity-100' : 'opacity-0'
        )}
      />
      <div className="relative h-16 flex items-center justify-between">
        <div className="flex items-center">
          {onBack ? (
            <BackButton label={t('header.back')} onClick={onBack} />
          ) : (
            <>
              <button
                type="button"
                onClick={onMenuToggle}
                aria-label={isMenuOpen ? t('header.closeMenu') : t('header.openMenu')}
                aria-expanded={isMenuOpen}
                className={ICON_BUTTON}
              >
                {account?.photoURL ? (
                  <img
                    src={account.photoURL}
                    alt=""
                    className="w-7 h-7 rounded-control object-cover"
                  />
                ) : (
                  <UserIcon size={24} aria-hidden="true" />
                )}
              </button>
              {showPanel && (
                <button
                  type="button"
                  onClick={onAdminOpen}
                  onPointerDown={onAdminIntent}
                  onMouseEnter={onAdminIntent}
                  onFocus={onAdminIntent}
                  aria-label={isAdmin ? t('header.openManagementPanel') : t('header.openMyPanel')}
                  className={ICON_BUTTON}
                >
                  <Handshake size={24} aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </div>

        {/* O nome repete o título grande da página, que já é o h1: o leitor de tela lê só aquele. */}
        <div
          aria-hidden="true"
          className="absolute inset-x-28 inset-y-0 flex items-center justify-center pointer-events-none"
        >
          <AnimatePresence>
            {showTitle && title && (
              <motion.span
                key={title}
                initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
                transition={reduceMotion ? FADE : SPRING}
                className="text-title font-semibold text-ink truncate"
              >
                {title}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center">
          {/* Esmaece em CSS, junto com o vidro, só com a página rolada; no topo, troca na hora. No Safari
              do iPhone, o fim do esmaecido do motion apagava a lupa por um quadro (2026-11-30). */}
          <span
            aria-hidden={hideSearch || undefined}
            style={isScrolled ? SEARCH_FADE : undefined}
            className={cn('flex', hideSearch && 'opacity-0 invisible')}
          >
            <button
              type="button"
              onClick={onSearchClick}
              aria-label={t('header.openSearch')}
              tabIndex={hideSearch ? -1 : undefined}
              className={ICON_BUTTON}
            >
              <Search size={24} aria-hidden="true" />
            </button>
          </span>
          {notificationSlot}
        </div>
      </div>
    </header>
  );
}
