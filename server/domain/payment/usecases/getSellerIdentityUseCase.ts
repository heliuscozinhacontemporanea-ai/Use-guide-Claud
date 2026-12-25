import { paymentAccountService } from '../factory';

/** Dono e razão social do CNPJ que vende; `null` quando a conta de recebimento não existe. */
export function getSellerIdentityUseCase(
  accountKey: string
): Promise<{ ownerUid: string; legalName: string | null } | null> {
  return paymentAccountService.getSeller(accountKey);
}
