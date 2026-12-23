import { Settings } from 'lucide-react';
import React, { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { hasPasswordSignInUseCase, UserRole } from '../../domain/auth';
import { useMyGates, useMyPromotions } from '../../domain/ticketing';
import { MainMenuView, useAccount, useUserPhoto, useUserProfile } from '../../domain/user';
import { useLocalizedRouting } from '../../shared/hooks/useLocalizedRouting';
import { cn } from '../../shared/utils/cn';
import { ToastContainer } from '../../ui/components/Toast';
import { StackSheet } from '../../ui/layouts/stack/StackSheet';
import {
  StackSubPageProvider,
  StackSubPageSlot,
  useStackSubPageHost,
} from '../../ui/layouts/stack/StackSubPage';
import type { StackEntry } from '../../ui/layouts/stack/stackTypes';
import { ScreenFallback } from '../../ui/lazy/DelayedFallback';
import {
  AboutLicensesView,
  AboutTermsView,
  AboutView,
  AccountView,
  AppearanceSettingsView,
  BuyerPurchasesComposition,
  ChangePasswordView,
  FavoritesList,
  ImageCropperView,
  LanguageSettingsView,
  MENU_SCREENS,
  MyBookingsView,
  MyPromotionsView,
  MyReviewsComposition,
  NotificationSettingsView,
  SettingsView,
  SupportCasesView,
  SupportView,
  UserTicketsHistoryView,
  UsernameSettingsView,
} from '../lazy/menuScreens';
import { prefetchWhenIdle } from '../lazy/prefetchWhenIdle';
import { ProfileHighlightsComposition } from '../compositions/ProfileHighlightsComposition';
import { signOut } from '../signOut';
import { MenuGatesScreen } from './MenuGatesScreen';
import {
  FULL_HEIGHT_MENU_VIEWS,
  MENU_TITLE_KEYS,
  type MenuView,
  menuPath,
  parentMenuView,
  visibleMenuView,
} from './menuViews';
import { useSideMenu } from './useSideMenu';

interface SideMenuProps {
  onPartnersOpen: () => void;
  /** Convite "Tem um negócio?" de quem ainda não tem conta (D35, item 9). */
  onPartnerInvite: () => void;
  onAdminOpen: () => void;
  onAdminIntent?: () => void;
}

/** Compõe as telas de vários domínios (perfil, ingressos, reservas, compras, favoritos, avaliações, conteúdo) no menu. */
export function SideMenu({
  onPartnersOpen,
  onPartnerInvite,
  onAdminOpen,
  onAdminIntent,
}: SideMenuProps) {
  const { t } = useTranslation();
  const { user, profile } = useAccount();
  // A linha Divulgação só aparece para quem divulga ou tem convite (D27).
  const promotions = useMyPromotions(Boolean(user && !user.isAnonymous));
  const hasPromotions = promotions.data.length > 0;
  // A linha Portaria só aparece para quem está na equipe de algum evento ou tem convite (C1).
  const gates = useMyGates(Boolean(user && !user.isAnonymous));
  const hasGates = gates.data.length > 0;
  const { goTo } = useLocalizedRouting();
  const {
    view: requestedView,
    sub,
    isOpen,
    openMenu,
    backTo,
    openSub,
    closeSub,
    closeMenu,
    closeMenuAndOpenItem,
  } = useSideMenu();
  // Papel vem da sessão (claims + perfil), a mesma fonte que o AppRouter usa para abrir os painéis.
  const isPartner = user?.role === UserRole.PARTNER;
  const isAdmin = user?.role === UserRole.ADMIN;
  const view = visibleMenuView(requestedView ?? 'main', Boolean(user));
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);

  const showView = (target: MenuView) => openMenu(target);
  const goBack = () => (sub ? closeSub() : backTo(parentMenuView(view)));

  // A página interna continua desenhada enquanto sai deslizando; solta quando a troca termina.
  const [renderedSub, setRenderedSub] = React.useState(sub);
  const latestSub = React.useRef(sub);
  latestSub.current = sub;
  React.useEffect(() => {
    if (sub) setRenderedSub(sub);
  }, [sub]);
  React.useEffect(() => {
    if (!isOpen) setRenderedSub(null);
  }, [isOpen]);
  const subPageHost = useStackSubPageHost({
    id: sub,
    renderedId: renderedSub,
    open: openSub,
    close: closeSub,
  });

  React.useEffect(() => {
    if (isOpen) return prefetchWhenIdle(MENU_SCREENS);
  }, [isOpen]);

  React.useEffect(() => {
    if (view !== 'account') {
      setShowDeleteConfirm(false);
    }
  }, [view]);

  const {
    userData,
    setUserData,
    memberSince,
    passwordData,
    setPasswordData,
    showPasswords,
    setShowPasswords,
    isLoading,
    message,
    setMessage,
    updateProfile,
    updatePassword,
    deleteAccount,
  } = useUserProfile(() => {
    goTo('explore');
  });

  const {
    photoURL,
    isUploading,
    imageToCrop,
    isCropping,
    crop,
    zoom,
    setZoom,
    fileInputRef,
    onCropChange,
    onZoomChange,
    onCropComplete,
    handlePhotoSelect,
    handleConfirmCrop,
    cancelCropping,
  } = useUserPhoto((msg) => setMessage(msg));

  const menuUser = user
    ? {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        emailVerified: user.emailVerified,
        role: user.role,
        isAnonymous: user.isAnonymous,
      }
    : null;

  const handleUpdatePassword = async () => {
    const success = await updatePassword();
    if (success) {
      setTimeout(goBack, 2000);
    }
  };

  const handleLogout = async () => {
    await signOut();
    closeMenu();
  };

  const renderViewFor = (v: MenuView): React.ReactNode => {
    switch (v) {
      case 'appearance':
        return <AppearanceSettingsView />;
      case 'language':
        return <LanguageSettingsView />;
      case 'settings':
        return (
          <SettingsView
            onOpenLanguage={() => showView('language')}
            onOpenAppearance={() => showView('appearance')}
            onOpenSupport={() => showView('support')}
            onOpenAbout={() => showView('about')}
            onOpenUsername={user ? () => showView('username') : undefined}
            onOpenNotifications={user ? () => showView('notifications') : undefined}
          />
        );
      case 'notifications':
        return <NotificationSettingsView isPartner={isPartner} />;
      case 'username':
        return <UsernameSettingsView />;
      case 'purchases':
        return (
          <BuyerPurchasesComposition
            onOpenTickets={() => showView('tickets')}
            onOpenBookings={() => showView('bookings')}
            onOpenListing={closeMenuAndOpenItem}
          />
        );
      case 'password':
        return (
          <ChangePasswordView
            passwordData={passwordData}
            setPasswordData={setPasswordData}
            showPasswords={showPasswords}
            setShowPasswords={setShowPasswords}
            isLoading={isLoading}
            onUpdatePassword={handleUpdatePassword}
          />
        );
      case 'about':
        return (
          <AboutView
            onOpenTerms={() => showView('terms')}
            onOpenPartnerTerms={() => showView('partner-terms')}
            onOpenLicenses={() => showView('licenses')}
          />
        );
      case 'terms':
        return <AboutTermsView document="terms" />;
      case 'partner-terms':
        return <AboutTermsView document="partner" />;
      case 'licenses':
        return <AboutLicensesView />;
      case 'support':
        return (
          <SupportView
            onOpenPurchases={user ? () => showView('purchases') : undefined}
            onOpenTickets={user ? () => showView('tickets') : undefined}
            onOpenBookings={user ? () => showView('bookings') : undefined}
            onOpenCases={user ? () => showView('support-cases') : undefined}
          />
        );
      case 'support-cases':
        return <SupportCasesView />;
      case 'promotions':
        return <MyPromotionsView />;
      case 'gate':
        return <MenuGatesScreen />;
      case 'tickets':
        return <UserTicketsHistoryView />;
      case 'bookings':
        return <MyBookingsView />;
      case 'reviews':
        return <MyReviewsComposition />;
      case 'favorites':
        return <FavoritesList onSelectItem={closeMenuAndOpenItem} />;
      case 'account':
        return (
          <AccountView
            user={menuUser}
            userData={{
              firstName: userData.firstName,
              lastName: userData.lastName,
              phone: userData.phone || '',
            }}
            setUserData={setUserData}
            isLoading={isLoading}
            isPartner={isPartner}
            showDeleteConfirm={showDeleteConfirm}
            setShowDeleteConfirm={setShowDeleteConfirm}
            onUpdateProfile={updateProfile}
            onChangePassword={() => {
              setMessage(null);
              setPasswordData({ current: '', new: '', confirm: '' });
              showView('password');
            }}
            onDeleteAccount={deleteAccount}
            hasPassword={hasPasswordSignInUseCase()}
          />
        );
      case 'main':
        return (
          <>
            <MainMenuView
              user={menuUser}
              userData={userData}
              username={profile?.username ?? null}
              memberSince={memberSince}
              isAdmin={isAdmin}
              isPartner={isPartner}
              isUploading={isUploading}
              photoURL={photoURL}
              onAccountOpen={() => showView('account')}
              onPurchasesOpen={() => showView('purchases')}
              onPartnersOpen={onPartnersOpen}
              onPartnerInvite={onPartnerInvite}
              onOpenTerms={() => showView('terms')}
              onAdminOpen={onAdminOpen}
              onAdminIntent={onAdminIntent}
              onLogout={handleLogout}
              onPhotoClick={() => fileInputRef.current?.click()}
              onPromotionsOpen={hasPromotions ? () => showView('promotions') : undefined}
              onGateOpen={hasGates ? () => showView('gate') : undefined}
              highlights={
                menuUser && (
                  <ProfileHighlightsComposition
                    onOpenTickets={() => showView('tickets')}
                    onOpenBookings={() => showView('bookings')}
                    onOpenFavorites={() => showView('favorites')}
                    onOpenReviews={() => showView('reviews')}
                  />
                )
              }
            />
            <input
              type="file"
              className="hidden"
              ref={fileInputRef}
              accept="image/*"
              onChange={handlePhotoSelect}
            />
          </>
        );
    }
  };

  const entries: StackEntry[] = menuPath(view).map((v) => ({
    key: v,
    title: t(MENU_TITLE_KEYS[v]),
    navBar: true,
    action:
      v === 'main'
        ? { label: t('settings.title'), icon: Settings, onClick: () => showView('settings') }
        : undefined,
    render: () => (
      <div
        className={cn(
          'w-full',
          FULL_HEIGHT_MENU_VIEWS.includes(v) && 'flex-1 flex flex-col *:flex-1'
        )}
      >
        <Suspense fallback={<ScreenFallback />}>{renderViewFor(v)}</Suspense>
      </div>
    ),
  }));
  if (sub) {
    // Página interna da tela de cima (ex.: o detalhe da reserva), desenhada por ela mesma (StackSubPage).
    // Ao voltar, a pilha mantém a cópia que sai, e `renderedSub` mantém o conteúdo até a troca acabar.
    entries.push({
      key: `${view}/${sub}`,
      title: subPageHost.title,
      navBar: true,
      render: () => <StackSubPageSlot fallback={<ScreenFallback />} />,
    });
  }

  return (
    <StackSubPageProvider value={subPageHost}>
      <StackSheet
        isOpen={isOpen}
        onClose={closeMenu}
        onBack={goBack}
        entries={entries}
        labels={{
          back: t('settings.back'),
          close: t('menu.closeMenu'),
          dialog: t('menu.profileTitle'),
        }}
        takeover={
          isCropping ? (
            <Suspense fallback={<ScreenFallback />}>
              <ImageCropperView
                imageToCrop={imageToCrop}
                crop={crop}
                zoom={zoom}
                onCropChange={onCropChange}
                onCropComplete={onCropComplete}
                onZoomChange={onZoomChange}
                setZoom={setZoom}
                onCancel={cancelCropping}
                onConfirm={handleConfirmCrop}
              />
            </Suspense>
          ) : undefined
        }
        onPopped={() => {
          if (!latestSub.current) setRenderedSub(null);
        }}
        overlay={
          <ToastContainer
            toasts={message ? [{ id: 'menu', message: t(message.text), type: message.type }] : []}
          />
        }
      />
    </StackSubPageProvider>
  );
}
