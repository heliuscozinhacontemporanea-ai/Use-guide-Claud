import { getOwnerSalesDocumentUseCase } from '../../../domain/partners';
import { getSellerIdentityUseCase } from '../../../domain/payment';

/** Quem vende, para quem está pagando (D56; Decreto 7.962/2013, art. 2º). */
export interface PurchaseSeller {
  /** Razão social ou, enquanto o Stripe não a devolve, o nome do estabelecimento ou do evento. */
  name: string;
  /** Só os números. */
  cnpj: string;
}

/**
 * Nome e CNPJ do vendedor. Uma falha aqui não impede o pagamento: a tela mostra a compra sem esta linha
 * e o erro fica no registro, com o ID da conta e sem o documento.
 */
export async function describePurchaseSeller(
  sellerAccountKey: string,
  fallbackName: string
): Promise<PurchaseSeller | null> {
  try {
    const identity = await getSellerIdentityUseCase(sellerAccountKey);
    if (!identity) return null;
    const cnpj = await getOwnerSalesDocumentUseCase(identity.ownerUid, sellerAccountKey);
    return { name: identity.legalName ?? fallbackName, cnpj: cnpj.replace(/\D/g, '') };
  } catch (error) {
    console.error({ domain: 'purchases', operation: 'describeSeller' }, 'falhou', {
      sellerAccountKey,
      name: error instanceof Error ? error.name : 'UnknownError',
    });
    return null;
  }
}
