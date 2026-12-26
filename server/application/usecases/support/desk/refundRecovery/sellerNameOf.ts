import {
  getPayoutEntryForReferenceUseCase,
  getSellerIdentityUseCase,
  type RefundRecovery,
} from '../../../../../domain/payment';

/** Razão social do CNPJ que vendeu, dado público (AGENTS.md §7.6); `null` quando ainda não a temos. */
export async function sellerNameOf(
  recovery: Pick<RefundRecovery, 'referenceType' | 'referenceId'>
): Promise<string | null> {
  const entry = await getPayoutEntryForReferenceUseCase(
    recovery.referenceType,
    recovery.referenceId
  );
  const seller = entry && (await getSellerIdentityUseCase(entry.accountKey));
  return seller?.legalName ?? null;
}
