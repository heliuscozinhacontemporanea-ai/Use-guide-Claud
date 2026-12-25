import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRole } from '../../domain/auth/types/auth';
import { i18n } from '../../shared/i18n';
import { SideMenu } from './SideMenu';

const authContextState = vi.hoisted(() => ({
  user: null as unknown,
  loading: false,
  photoURL: null as string | null,
  profile: null as unknown,
}));

vi.mock('../../domain/auth', async () => ({
  UserRole: (
    await vi.importActual<typeof import('../../domain/auth/types/auth')>(
      '../../domain/auth/types/auth'
    )
  ).UserRole,
  getSignInMethodUseCase: vi.fn().mockReturnValue('password'),
  logoutUseCase: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../domain/favorites', () => ({
  FavoritesList: ({ onBack }: { onBack: () => void }) => (
    <div>
      <span>favorites-view</span>
      <button onClick={onBack}>voltar-fav</button>
    </div>
  ),
}));

vi.mock('../../domain/bookings', () => ({
  MyBookingsView: ({ onBack }: { onBack: () => void }) => (
    <div>
      <span>my-bookings-view</span>
      <button onClick={onBack}>voltar-bookings</button>
    </div>
  ),
}));

vi.mock('../../domain/ticketing', () => ({
  UserTicketsHistoryView: ({ onBack }: { onBack: () => void }) => (
    <div>
      <span>user-tickets-view</span>
      <button onClick={onBack}>voltar-tickets</button>
    </div>
  ),
  MyPromotionsView: () => <span>my-promotions-view</span>,
  useMyPromotions: () => ({ data: [], loading: false, error: false, reload: vi.fn() }),
  MyGatesView: () => <span>my-gates-view</span>,
  useMyGates: () => ({ data: [], loading: false, error: false, reload: vi.fn() }),
}));

vi.mock('../../domain/content', () => ({
  AboutView: ({ onBack }: { onBack: () => void }) => (
    <div>
      <span>about-view</span>
      <button onClick={onBack}>voltar-about</button>
    </div>
  ),
  SupportView: ({ onBack }: { onBack: () => void }) => (
    <div>
      <span>support-view</span>
      <button onClick={onBack}>voltar-support</button>
    </div>
  ),
}));

vi.mock('../../domain/user', () => ({
  useAccount: () => authContextState,
  useUserProfile: () => ({
    userData: { firstName: 'Maria', lastName: 'Silva', phone: '+5511999999999' },
    setUserData: vi.fn(),
    passwordData: { current: '', new: '', confirm: '' },
    setPasswordData: vi.fn(),
    showPasswords: { current: false, new: false, confirm: false },
    setShowPasswords: vi.fn(),
    isLoading: false,
    message: null,
    setMessage: vi.fn(),
    updateProfile: vi.fn(),
    updatePassword: vi.fn(),
    deleteAccount: vi.fn(),
  }),
  useUserPhoto: () => ({
    photoURL: null,
    isUploading: false,
    imageToCrop: null,
    isCropping: false,
    crop: { x: 0, y: 0 },
    zoom: 1,
    setZoom: vi.fn(),
    fileInputRef: { current: null },
    onCropChange: vi.fn(),
    onZoomChange: vi.fn(),
    onCropComplete: vi.fn(),
    handlePhotoSelect: vi.fn(),
    handleConfirmCrop: vi.fn(),
    cancelCropping: vi.fn(),
  }),
  ChangePasswordView: () => <div>change-password-view</div>,
  ImageCropperView: () => <div>cropper-view</div>,
  MainMenuView: ({ onFavoritesOpen, onAboutOpen, onSupportOpen }: Record<string, () => void>) => (
    <div>
      <span>main-menu-view</span>
      <button onClick={onFavoritesOpen}>open-favorites</button>
      <button onClick={onAboutOpen}>open-about</button>
      <button onClick={onSupportOpen}>open-support</button>
    </div>
  ),
  AccountView: ({ onBack }: { onBack: () => void }) => (
    <div>
      <span>account-view</span>
      <button onClick={onBack}>voltar-account</button>
    </div>
  ),
  SettingsView: ({ onBack, onOpenLanguage, onOpenAppearance }: Record<string, () => void>) => (
    <div>
      <span>settings-view</span>
      <button onClick={onBack}>voltar-settings</button>
      <button onClick={onOpenLanguage}>open-lang</button>
      <button onClick={onOpenAppearance}>open-appear</button>
    </div>
  ),
  LanguageSettingsView: ({ onBack }: { onBack: () => void }) => (
    <div>
      <span>language-view</span>
      <button onClick={onBack}>voltar-lang</button>
    </div>
  ),
  AppearanceSettingsView: ({ onBack }: { onBack: () => void }) => (
    <div>
      <span>appearance-view</span>
      <button onClick={onBack}>voltar-appear</button>
    </div>
  ),
}));

function renderSideMenu(initialUrl = '/?menu=1') {
  return render(
    <MemoryRouter initialEntries={[initialUrl]}>
      <SideMenu onPartnersOpen={vi.fn()} onPartnerInvite={vi.fn()} onAdminOpen={vi.fn()} />
    </MemoryRouter>
  );
}

describe('SideMenu', () => {
  // Sub-telas sob demanda: carregadas antes, para o teste não depender da velocidade da máquina.
  beforeAll(async () => {
    await Promise.all([
      import('../lazy/entries/contentViews'),
      import('../lazy/entries/bookingMenuViews'),
      import('../lazy/entries/ticketMenuViews'),
      import('../lazy/entries/favoritesList'),
      import('../lazy/entries/userViews'),
    ]);
  });

  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    authContextState.user = {
      uid: 'user-1',
      email: 'user@test.com',
      displayName: 'Maria Silva',
      role: UserRole.USER,
    };
  });

  it('renderiza MainMenuView quando menu=1', () => {
    renderSideMenu('/?menu=1');
    expect(screen.getByText('main-menu-view')).toBeTruthy();
  });

  it('renderiza FavoritesList quando menu=favorites', async () => {
    renderSideMenu('/?menu=favorites');
    expect(await screen.findByText('favorites-view')).toBeTruthy();
  });

  it('renderiza MyBookingsView quando menu=bookings', async () => {
    renderSideMenu('/?menu=bookings');
    expect(await screen.findByText('my-bookings-view')).toBeTruthy();
  });

  it('renderiza UserTicketsHistoryView quando menu=tickets', async () => {
    renderSideMenu('/?menu=tickets');
    expect(await screen.findByText('user-tickets-view')).toBeTruthy();
  });

  it('renderiza AboutView quando menu=about', async () => {
    renderSideMenu('/?menu=about');
    expect(await screen.findByText('about-view')).toBeTruthy();
  });

  it('renderiza SupportView quando menu=support', async () => {
    renderSideMenu('/?menu=support');
    expect(await screen.findByText('support-view')).toBeTruthy();
  });

  it('redireciona para main se deslogado ao tentar acessar tela privada', () => {
    authContextState.user = null;
    renderSideMenu('/?menu=favorites');
    expect(screen.getByText('main-menu-view')).toBeTruthy();
  });
});
