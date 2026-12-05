import { appBadge } from '../../factory';

/** Põe no ícone do app o número de avisos não lidos; com zero, o marcador some (D40). */
export function syncAppBadgeUseCase(unreadCount: number): void {
  appBadge.show(unreadCount);
}
