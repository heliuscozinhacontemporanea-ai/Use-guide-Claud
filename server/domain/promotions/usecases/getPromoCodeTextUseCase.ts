import { promoCodeService } from '../factory';

/** O código como o comprador digitou ("DUNA10"), para o comprovante; `null` se ele não existe mais. */
export function getPromoCodeTextUseCase(id: string): Promise<string | null> {
  return promoCodeService.codeText(id);
}
