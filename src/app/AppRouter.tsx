import { AnimatePresence } from 'motion/react';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useSearchParams } from 'react-router-dom';
import { UserRole } from '../domain/auth';
import { destinationBySlug, useGuideCatalog } from '../domain/guide';
import { NotificationBell } from '../domain/notifications';
import { prefetchPartnerPanelUseCase } from '../domain/partners';
import { useAccount, useAccountEntry } from '../domain/user';
import { ACCOUNT_ACTION_PATH } from '../shared/constants/accountActionPath';
import { isPageInsideTab, pageTitleKey, tabOfRoute } from '../shared/constants/navigation';
import { useLocalizedRouting, useSyncLocaleWithUrl } from '../shared/hooks/useLocalizedRouting';
import { useScrollLock } from '../shared/hooks/useScrollLock';
import { useUI, useUIStore } from '../shared/stores/useUIStore';
import { BottomNav } from '../ui/components/BottomNav';
import { SearchPillVisibilityContext } from '../ui/components/searchPillVisibility';
import { Header } from '../ui/layouts/Header';
import { ScreenFallback } from '../ui/lazy/DelayedFallback';
import { BackdropCard } from './BackdropCard';
import { useClaimListing } from './claim/useClaimListing';
import { ListingDetailComposition } from './compositions/ListingDetailComposition';
import { AboutTermsView } from './lazy/menuScreens';
import { prefetchChunk } from '../ui/lazy/loadChunk';
import { prefetchWhenIdle } from './lazy/prefetchWhenIdle';
import {
  AdminPanelComposition,
  ClaimListingSheet,
  COMMON_SCREENS,
  LoginModal,
  loadAdminPanel,
  loadPartnerPortal,
  PartnerJoinSheet,
  PartnerPortalComposition,
  SearchSheet,
} from './lazy/screens';
import { useOpenedOnce } from './lazy/useOpenedOnce';
import { SideMenu } from './menu/SideMenu';
import { useSideMenu } from './menu/useSideMenu';
import { usePartnerInvite } from './partnerJoin/usePartnerInvite';
import { useClaimStore } from './stores/claimStore';
import { RoutedPage } from './tabPage/RoutedPage';
import { TabPageUnderlay } from './tabPage/TabPageUnderlay';
import { useReselectTab } from './tabPage/useReselectTab';
import { useSwipeBack } from './tabPage/useSwipeBack';
import { useTabPageBack } from './tabPage/useTabPageBack';
import { useNotificationNavigation } from './useNotificationNavigation';
import { useOpenListing } from './useOpenListing';
import { useRouteSEO } from './useRouteSEO';
import { SCROLLED_PX, useScrollContainer } from './useScrollContainer';
import { useSearchSheet } from './useSearchSheet';
import { useTabMemory } from './useTabMemory';

// Tempo para a folha do menu terminar de descer antes de outra subir.
const SHEET_SWAP_MS = 450;

export function AppRouter() {
  const { user, profile, photoURL, refreshProfile } = useAccount();
  const accountEntry = useAccountEntry();
  const isPartner = user?.role === UserRole.PARTNER;
  const isAdmin = user?.role === UserRole.ADMIN;

  const location = useLocation();
  const { routeKey, destinationSlug, isDestinationsIndex, pathFor } = useLocalizedRouting();
  const titleKey = pageTitleKey({ routeKey, isDestinationsIndex });
  const pageInTab = isPageInsideTab({ routeKey, destinationSlug, isDestinationsIndex });
  // Trocar de pílula dentro de Experiências ou Serviços não troca de página (só a lista muda).
  const tab = tabOfRoute(routeKey);
  const pageKey = tab === 'experiences' || tab === 'services' ? tab : location.pathname;
  useSyncLocaleWithUrl();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation();
  const { isLoginModalOpen, closeLoginModal, openLoginModal, showToast } = useUI();
  const loginModalTab = useUIStore((state) => state.loginModalTab);
  const loginNote = useUIStore((state) => state.loginNote);

  useEffect(() => prefetchWhenIdle(COMMON_SCREENS), []);
  useEffect(() => {
    if (isPartner) return prefetchWhenIdle([loadPartnerPortal]);
    if (isAdmin) return prefetchWhenIdle([loadAdminPanel]);
  }, [isPartner, isAdmin]);

  useEffect(() => {
    if (searchParams.get('login') === '1') {
      openLoginModal();
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('login');
          return next;
        },
        { replace: true }
      );
    }
  }, [searchParams, openLoginModal, setSearchParams]);

  const isPartnerPortalOpen = searchParams.get('partner') === '1';

  // Toque no atalho do painel (topo ou Perfil): código e dados da abertura começam a carregar (D40, P12).
  const handlePanelIntent = () => {
    if (isPartner && user) {
      prefetchChunk(loadPartnerPortal);
      prefetchPartnerPanelUseCase(user.uid);
    } else if (isAdmin) {
      prefetchChunk(loadAdminPanel);
    }
  };

  const handleAdminOpen = () => {
    const target = isAdmin ? 'admin' : isPartner ? 'partner' : null;
    if (!target) {
      return;
    }
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('admin');
        next.delete('partner');
        next.set(target, '1');
        return next;
      },
      { replace: true }
    );
    setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('menu');
          next.delete('admin');
          next.delete('partner');
          next.set(target, '1');
          return next;
        },
        { replace: true }
      );
    }, 850);
  };

  // O papel de parceiro vem do perfil no Firestore: recarrega antes de abrir o portal recém-liberado.
  const openPartnerPortalAfterSignup = async () => {
    await refreshProfile();
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('partners');
        next.delete('menu');
        next.set('partner', '1');
        return next;
      },
      { replace: true }
    );
  };

  const { items, events, loading: catalogLoading, error: catalogError } = useGuideCatalog();

  const search = useSearchSheet();
  // Lupa do topo escondida enquanto a busca em pílula da página está à vista (DESIGN.md §8).
  const [searchPillVisible, setSearchPillVisible] = useState(false);
  const isSearchOpen = search.isOpen;
  const { isOpen: isMenuOpen, openMenu, closeMenu } = useSideMenu();
  const openNotificationLink = useNotificationNavigation(openMenu);
  const isPartnersOpen = searchParams.get('partners') === '1';

  const { selectedItem, setSelectedItem, growsFromCard } = useOpenListing({
    items,
    events,
    catalogReady: !catalogLoading && !catalogError,
  });
  useRouteSEO({
    selectedItem,
    isAdminOpen: searchParams.get('admin') === '1',
    isPartnersOpen,
  });

  const setIsPartnersOpen = (open: boolean) => {
    setSearchParams((prev) => {
      const nextParams = new URLSearchParams(prev);
      if (open) {
        nextParams.set('partners', '1');
      } else {
        nextParams.delete('partners');
      }
      return nextParams;
    });
  };

  // As folhas em pilha dividem o mesmo progresso (D33): o menu desce primeiro e o Seja parceiro sobe
  // depois, para uma não esconder a outra.
  const openPartnerJoin = useCallback(() => {
    setSearchParams(
      (prev) => {
        const nextParams = new URLSearchParams(prev);
        nextParams.delete('menu');
        return nextParams;
      },
      { replace: true }
    );
    setTimeout(
      () =>
        setSearchParams((prev) => {
          const nextParams = new URLSearchParams(prev);
          nextParams.set('partners', '1');
          return nextParams;
        }),
      SHEET_SWAP_MS
    );
  }, [setSearchParams]);
  const startPartnerInvite = usePartnerInvite(openPartnerJoin);
  // Volta para "Assumir anúncio" depois do login, mesmo com o anúncio já fechado (D35, 4a).
  useClaimListing();

  useScrollLock(isMenuOpen);
  useScrollLock(isSearchOpen);
  useScrollLock(isPartnersOpen);
  useScrollLock(!!selectedItem);
  useScrollLock(isLoginModalOpen && !isMenuOpen);

  const { scrollContainerRef, isScrolled, isPastTitle, savedScrollTop } = useScrollContainer(
    location.pathname
  );
  const tabPageBack = useTabPageBack(pathFor('explore'));
  // Voltar arrastando da esquerda para a direita (P18), só com a página livre de folhas por cima.
  const swipe = useSwipeBack({
    scrollerRef: scrollContainerRef,
    enabled: pageInTab && !selectedItem && !isSearchOpen && !isMenuOpen && !isLoginModalOpen,
    onLeave: tabPageBack.goBack,
  });
  const rememberedPlace = useTabMemory(location);
  const reselectTab = useReselectTab(scrollContainerRef);
  const isAccountActionPage = location.pathname === ACCOUNT_ACTION_PATH;
  const isAdminOpen = searchParams.get('admin') === '1';
  const isHideGlobalUI =
    isAccountActionPage || isAdminOpen || isPartnerPortalOpen || location.pathname === '/admin';
  // Anúncio é página da aba, abaixo da barra (P23); aberto pela busca ou sem a barra, fica por cima.
  const listingCoversTabBar = isSearchOpen || isHideGlobalUI;
  // O que fica atrás do anúncio sai do toque, do Tab e do leitor de tela; a barra de abas continua.
  const behindListing = Boolean(selectedItem) && !listingCoversTabBar;

  const loginMounted = useOpenedOnce(isLoginModalOpen);
  const partnersMounted = useOpenedOnce(isPartnersOpen);
  const claimOpen = useClaimStore((state) => state.target !== null);
  const claimMounted = useOpenedOnce(claimOpen);
  const searchMounted = useOpenedOnce(isSearchOpen);
  const openClaim = useClaimStore((state) => state.open);

  return (
    <div className="relative h-dvh bg-black text-ink selection:bg-teal-500/30">
      <BackdropCard>
        {/* O fundo vira cartão atrás de qualquer folha pelo `BackdropCard` (D33). */}
        {swipe.phase !== 'idle' && (
          <TabPageUnderlay
            pathname={tabPageBack.target.pathname}
            search={tabPageBack.target.search}
            scrollTop={savedScrollTop(tabPageBack.target.pathname)}
            offset={swipe.offset}
          />
        )}
        <div ref={scrollContainerRef} className="relative h-full overflow-y-auto no-scrollbar">
          {!isHideGlobalUI && (
            <div inert={behindListing || undefined} className="contents">
              <Header
                onSearchClick={search.open}
                isMenuOpen={isMenuOpen}
                onMenuToggle={() => (isMenuOpen ? closeMenu() : openMenu())}
                // No arraste de voltar, o vidro só entra se uma das duas telas estiver rolada.
                isScrolled={
                  isScrolled ||
                  (swipe.phase !== 'idle' &&
                    savedScrollTop(tabPageBack.target.pathname) > SCROLLED_PX)
                }
                title={titleKey ? t(titleKey) : (destinationBySlug(destinationSlug)?.name ?? null)}
                showTitle={isPastTitle}
                onBack={pageInTab ? swipe.back : undefined}
                hideSearch={searchPillVisible}
                onAdminOpen={handleAdminOpen}
                onAdminIntent={handlePanelIntent}
                isAdmin={isAdmin}
                isPartner={isPartner}
                account={
                  user
                    ? {
                        photoURL,
                        displayName: profile?.displayName || user.displayName,
                        email: user.email,
                      }
                    : null
                }
                notificationSlot={
                  user ? (
                    <NotificationBell
                      uid={user.uid}
                      onNavigate={openNotificationLink}
                      onOpenSettings={() => openMenu('notifications')}
                    />
                  ) : null
                }
              />
            </div>
          )}

          {isAdminOpen ? (
            <Suspense fallback={<ScreenFallback className="min-h-dvh bg-app p-6" />}>
              <AdminPanelComposition />
            </Suspense>
          ) : isPartnerPortalOpen ? (
            <Suspense fallback={<ScreenFallback className="min-h-dvh bg-app p-6" />}>
              <PartnerPortalComposition />
            </Suspense>
          ) : (
            <SearchPillVisibilityContext.Provider value={setSearchPillVisible}>
              <RoutedPage
                location={location}
                pageKey={pageKey}
                titleKey={titleKey}
                bare={isAccountActionPage}
                inert={behindListing}
                swipe={swipe}
                onSelectItem={setSelectedItem}
                onOpenSearch={search.open}
              />
            </SearchPillVisibilityContext.Provider>
          )}

          {!isHideGlobalUI && (
            <BottomNav rememberedPlace={rememberedPlace} onReselect={reselectTab} />
          )}

          <SideMenu
            onPartnersOpen={openPartnerJoin}
            onPartnerInvite={startPartnerInvite}
            onAdminOpen={handleAdminOpen}
            onAdminIntent={handlePanelIntent}
          />

          {partnersMounted && (
            <Suspense fallback={null}>
              <PartnerJoinSheet
                isOpen={isPartnersOpen}
                onClose={() => setIsPartnersOpen(false)}
                onNeedAccount={() => {
                  setIsPartnersOpen(false);
                  startPartnerInvite();
                }}
                onClaim={(target) => {
                  setIsPartnersOpen(false);
                  setTimeout(() => openClaim(target), SHEET_SWAP_MS);
                }}
                onJoined={() => {
                  showToast(t('partnerGuide.join.ready'), 'success');
                  void openPartnerPortalAfterSignup();
                }}
              />
            </Suspense>
          )}

          {claimMounted && (
            <Suspense fallback={null}>
              <ClaimListingSheet
                onOpenPanel={() => {
                  // O pedido pode ter começado no anúncio: ele fecha para o painel aparecer.
                  setSelectedItem(null);
                  void openPartnerPortalAfterSignup();
                }}
              />
            </Suspense>
          )}

          {searchMounted && (
            <Suspense fallback={null}>
              {/* Com um anúncio aberto pela busca, a folha desce e volta quando ele fecha (d23). */}
              <SearchSheet
                isOpen={isSearchOpen && !selectedItem}
                onClose={search.close}
                onSelectItem={setSelectedItem}
              />
            </Suspense>
          )}

          {/* Anúncio em tela cheia (2026-11-10): a foto cresce do cartão e volta ao fechar. */}
          <AnimatePresence>
            {selectedItem && (
              <ListingDetailComposition
                key={selectedItem.id}
                item={selectedItem}
                coversTabBar={listingCoversTabBar}
                growsFromCard={growsFromCard}
                onClose={() => setSelectedItem(null)}
              />
            )}
          </AnimatePresence>

          {loginMounted && (
            <Suspense fallback={null}>
              <LoginModal
                actions={accountEntry}
                isOpen={isLoginModalOpen}
                onClose={closeLoginModal}
                initialTab={loginModalTab}
                note={loginNote}
                renderTerms={(onBack) => (
                  <Suspense fallback={<ScreenFallback />}>
                    <AboutTermsView document="terms" onBack={onBack} />
                  </Suspense>
                )}
              />
            </Suspense>
          )}
        </div>
      </BackdropCard>
    </div>
  );
}
