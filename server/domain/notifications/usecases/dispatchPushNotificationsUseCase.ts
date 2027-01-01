import { pushDispatchService } from '../factory';
import type { DispatchResult, StillTrue } from '../services/pushDispatchService';

/** Envia o que está na fila; `stillTrue` confere, na hora do envio, se o aviso ainda faz sentido. */
export function dispatchPushNotificationsUseCase(
  now = new Date(),
  stillTrue?: StillTrue
): Promise<DispatchResult> {
  return pushDispatchService.dispatch(now, stillTrue);
}
