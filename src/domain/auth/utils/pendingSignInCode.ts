import type { LoginChoice } from '../../../shared/stores/useUIStore';
import type { SignInCodeRequest } from '../types/auth';

/**
 * Código pedido e ainda não digitado. Fica no aparelho porque o celular costuma recarregar o app enquanto
 * a pessoa abre o e-mail; sozinho não abre nada, e some quando vence ou é usado.
 */
export interface PendingSignInCode extends SignInCodeRequest {
  sentAt: number;
  choice: LoginChoice | null;
  /** A folha estava aberta: recarregou, ela volta. */
  sheetOpen: boolean;
}

const KEY = 'useguide.signInCode';

export function readPendingSignInCode(now = Date.now()): PendingSignInCode | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as PendingSignInCode | null;
    if (!saved) return null;
    if (Date.parse(saved.expiresAt) > now) return saved;
    localStorage.removeItem(KEY);
  } catch {
    // Navegador sem armazenamento: o código vale só enquanto a folha estiver aberta.
  }
  return null;
}

export function savePendingSignInCode(pending: PendingSignInCode | null): void {
  try {
    if (pending) localStorage.setItem(KEY, JSON.stringify(pending));
    else localStorage.removeItem(KEY);
  } catch {
    // Igual a acima.
  }
}
