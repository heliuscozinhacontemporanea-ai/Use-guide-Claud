import { getListingVerificationService } from '../factory';

/**
 * CNPJ descriptografado: para pré-preencher a conta Stripe do próprio parceiro (D14) e para quem está
 * pagando ver de quem compra (D56, Decreto 7.962/2013, art. 2º). Nenhum outro uso.
 */
export function getOwnerSalesDocumentUseCase(ownerId: string, accountKey: string): Promise<string> {
  return getListingVerificationService().getSalesDocument(ownerId, accountKey);
}
