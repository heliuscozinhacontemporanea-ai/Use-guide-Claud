import { fieldEncryption } from '../../infrastructure/crypto/fieldEncryptionFactory';
import { FirebaseAdminTransactionAdapter } from './adapters/firebaseAdminTransactionAdapter';
import { FirestoreAccountDebtAdapter } from './adapters/firestoreAccountDebtAdapter';
import { FirestoreDisputeAdapter } from './adapters/firestoreDisputeAdapter';
import { FirestorePaymentAccountAdapter } from './adapters/firestorePaymentAccountAdapter';
import { FirestorePayoutEntryAdapter } from './adapters/firestorePayoutEntryAdapter';
import { FirestorePlanNumberAdapter } from './adapters/firestorePlanNumberAdapter';
import { FirestorePlanSubscriptionAdapter } from './adapters/firestorePlanSubscriptionAdapter';
import { FirestoreRefundRecoveryAdapter } from './adapters/firestoreRefundRecoveryAdapter';
import { FirestoreSaleClaimAdapter } from './adapters/firestoreSaleClaimAdapter';
import { StripeBillingGatewayAdapter } from './adapters/stripeBillingGatewayAdapter';
import { StripeConnectMarketplaceAdapter } from './adapters/stripeConnectMarketplaceAdapter';
import { StripeDisputeGatewayAdapter } from './adapters/stripeDisputeGatewayAdapter';
import { StripePaymentGatewayAdapter } from './adapters/stripePaymentGatewayAdapter';
import { StripePayoutTransferAdapter } from './adapters/stripePayoutTransferAdapter';
import type { MarketplaceAccountPort } from './ports/marketplaceAccountPort';
import type { PaymentGatewayPort } from './ports/paymentGatewayPort';
import type { TransactionRepositoryPort } from './ports/transactionRepositoryPort';
import { BillingService } from './services/billingService';
import { CheckoutService } from './services/checkoutService';
import { DebtService } from './services/debtService';
import { DisputeService } from './services/disputeService';
import { PaymentAccountService } from './services/paymentAccountService';
import { PayoutService } from './services/payoutService';
import { RefundPixPaymentService } from './services/refundPixPaymentService';
import { RefundRecoveryInspector } from './services/refundRecoveryInspector';
import { RefundRecoveryService } from './services/refundRecoveryService';
import { SaleClaimService } from './services/saleClaimService';
import { StripePaymentService } from './services/stripePaymentService';

export const paymentGatewayAdapter: PaymentGatewayPort = new StripePaymentGatewayAdapter();
export const marketplaceAccountAdapter: MarketplaceAccountPort =
  new StripeConnectMarketplaceAdapter();
export const transactionRepository: TransactionRepositoryPort =
  new FirebaseAdminTransactionAdapter();

export const debtService = new DebtService(
  new FirestoreAccountDebtAdapter(),
  paymentGatewayAdapter
);

export const paymentAccountService = new PaymentAccountService(
  new FirestorePaymentAccountAdapter(),
  marketplaceAccountAdapter,
  debtService
);

export const stripePaymentService = new StripePaymentService(
  paymentGatewayAdapter,
  transactionRepository,
  paymentAccountService,
  new FirestorePlanNumberAdapter()
);

export const payoutService = new PayoutService(
  new FirestorePayoutEntryAdapter(),
  new StripePayoutTransferAdapter(),
  paymentAccountService,
  debtService,
  paymentGatewayAdapter
);

export const saleClaimService = new SaleClaimService(
  new FirestoreSaleClaimAdapter(),
  payoutService,
  paymentGatewayAdapter
);

const refundRecoveryRepository = new FirestoreRefundRecoveryAdapter();

export const refundRecoveryInspector = new RefundRecoveryInspector(
  refundRecoveryRepository,
  paymentGatewayAdapter,
  transactionRepository
);

export const refundRecoveryService = new RefundRecoveryService(
  refundRecoveryRepository,
  paymentGatewayAdapter,
  payoutService,
  refundRecoveryInspector
);

export const refundPixPaymentService = new RefundPixPaymentService(
  refundRecoveryRepository,
  refundRecoveryInspector,
  fieldEncryption
);

export const disputeService = new DisputeService(
  new FirestoreDisputeAdapter(),
  new StripeDisputeGatewayAdapter()
);

export const checkoutService = new CheckoutService(stripePaymentService, transactionRepository);

let billingService: BillingService | null = null;

export function getBillingService(): BillingService {
  billingService ??= new BillingService(
    new StripeBillingGatewayAdapter(),
    new FirestorePlanSubscriptionAdapter(),
    new FirestorePlanNumberAdapter()
  );
  return billingService;
}
