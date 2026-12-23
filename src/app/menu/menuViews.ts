/**
 * Sub-telas do menu lateral. A tela aberta fica na URL (`?menu=<view>`), então o menu pode ser
 * aberto direto numa sub-tela (ex: "Ver minhas reservas" depois do pagamento) e sobrevive ao recarregar.
 */
export const MENU_VIEWS = [
  'main',
  'account',
  'password',
  'tickets',
  'bookings',
  'favorites',
  'reviews',
  'settings',
  'purchases',
  'username',
  'language',
  'appearance',
  'support',
  'about',
  'terms',
  'partner-terms',
  'licenses',
  'notifications',
  'promotions',
  'gate',
  'support-cases',
] as const;
export type MenuView = (typeof MENU_VIEWS)[number];

const MAIN_MENU_PARAM = '1';

/** Para onde o botão "voltar" de cada sub-tela leva. */
const PARENT_VIEW: Record<Exclude<MenuView, 'main'>, MenuView> = {
  account: 'main',
  password: 'account',
  tickets: 'main',
  bookings: 'main',
  favorites: 'main',
  reviews: 'main',
  settings: 'main',
  purchases: 'main',
  username: 'settings',
  language: 'settings',
  appearance: 'settings',
  support: 'settings',
  about: 'settings',
  terms: 'about',
  'partner-terms': 'about',
  licenses: 'about',
  notifications: 'settings',
  promotions: 'main',
  gate: 'main',
  'support-cases': 'support',
};

/** Sub-telas com dados do próprio usuário: sem login, o menu mostra a tela principal (com o login). */
const PRIVATE_VIEWS: readonly MenuView[] = [
  'account',
  'password',
  'tickets',
  'bookings',
  'favorites',
  'reviews',
  'purchases',
  'username',
  'promotions',
  'gate',
  'notifications',
  'support-cases',
];

function isMenuView(value: string): value is MenuView {
  return (MENU_VIEWS as readonly string[]).includes(value);
}

/** `null` = menu fechado. Valor desconhecido abre a tela principal. */
export function parseMenuParam(value: string | null): MenuView | null {
  if (value === null) return null;
  return isMenuView(value) ? value : 'main';
}

export function menuParamFor(view: MenuView): string {
  return view === 'main' ? MAIN_MENU_PARAM : view;
}

export function parentMenuView(view: MenuView): MenuView {
  return view === 'main' ? 'main' : PARENT_VIEW[view];
}

export function visibleMenuView(view: MenuView, isAuthenticated: boolean): MenuView {
  return !isAuthenticated && PRIVATE_VIEWS.includes(view) ? 'main' : view;
}

/** Caminho da primeira tela do menu até `view` (a pilha da folha do perfil, D33). */
export function menuPath(view: MenuView): MenuView[] {
  const path: MenuView[] = [view];
  let current = view;
  while (current !== 'main' && path.length < MENU_VIEWS.length) {
    current = parentMenuView(current);
    path.unshift(current);
  }
  return path;
}

/** Telas que ocupam a altura toda do menu e rolam por dentro. */
export const FULL_HEIGHT_MENU_VIEWS: readonly MenuView[] = [
  'settings',
  'username',
  'language',
  'appearance',
  'support',
  'about',
  'terms',
  'partner-terms',
  'licenses',
  'notifications',
  'support-cases',
];

/** Título de cada tela na barra fixa da folha do perfil (D33). */
export const MENU_TITLE_KEYS: Record<MenuView, string> = {
  main: 'menu.profileTitle',
  account: 'profile.account',
  password: 'account.password.title',
  tickets: 'ticketWallet.title',
  bookings: 'bookings.buyer.myBookingsTitle',
  favorites: 'favorites.title',
  reviews: 'myReviews.title',
  settings: 'settings.title',
  purchases: 'purchases.title',
  username: 'username.title',
  language: 'settings.language',
  appearance: 'settings.appearance',
  support: 'help.title',
  about: 'appAbout.title',
  terms: 'appAbout.terms',
  'partner-terms': 'legal.partner.title',
  licenses: 'appAbout.licensesTitle',
  notifications: 'notify.settingsTitle',
  promotions: 'promoters.user.title',
  gate: 'gateStaff.mine.title',
  'support-cases': 'supportCases.menuTitle',
};
