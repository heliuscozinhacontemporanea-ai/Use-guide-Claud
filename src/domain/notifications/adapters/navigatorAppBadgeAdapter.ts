import type { AppBadgePort } from '../ports/appBadgePort';

type BadgeNavigator = Navigator & {
  setAppBadge?: (count?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

/**
 * API de marcador do navegador: no iPhone só no app adicionado à Tela de Início (iOS 16.4+), no
 * Android e no computador com o app instalado. Sem suporte, não faz nada.
 * Referência: https://developer.mozilla.org/docs/Web/API/Badging_API
 */
export class NavigatorAppBadgeAdapter implements AppBadgePort {
  show(count: number): void {
    const nav = navigator as BadgeNavigator;
    if (!nav.setAppBadge || !nav.clearAppBadge) return;
    const done = count > 0 ? nav.setAppBadge(count) : nav.clearAppBadge();
    // Sem permissão de notificação o navegador recusa: o marcador só não aparece.
    done.catch(() => undefined);
  }
}
