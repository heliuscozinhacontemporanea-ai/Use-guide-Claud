import { logoutUseCase } from '../domain/auth';
import { disablePushOnThisDeviceUseCase } from '../domain/notifications';
import { forgetPanelSegmentsUseCase } from '../domain/partners';

/** Sair da conta: antes, este aparelho deixa de receber os avisos dela (D25). */
export async function signOut(): Promise<void> {
  await disablePushOnThisDeviceUseCase().catch(() => undefined);
  // A cópia dos segmentos do painel é da conta que sai (D40).
  forgetPanelSegmentsUseCase();
  await logoutUseCase();
}
