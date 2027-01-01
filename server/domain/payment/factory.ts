import { fieldEncryption } from '../../infrastructure/crypto/fieldEncryptionFactory';
import { FirebaseAdminTransactionAdapter } from './adapters/firebaseAdminTransactionAdapter';
import { FirestoreAccountDebtAdapter } from './adapters/firestoreAccountDebtAdapter';
import { FirestoreDisputeAdapter } from './adapters/firestoreDisputeAdapter';
import { FirestorePaymentAccountAdapter } from './adapters/firestorePaymentAccountAdapter';
import { FirestorePaymentMonitorAdapter } from './adapters/firestorePaymentMonitorAdapter';
import { FirestorePayoutEntryAdapter } from './adapters/firestorePayoutEntryAdapter';
import { FirestorePlanNumberAdapter } from './adapters/firestorePlanNumberAdapter';
import { FirestorePlanSubscriptionAdapter } from './adapters/firestorePlanSubscriptionAdapter';
import { FirestoreRefundRecoveryAdapter } from './adapters/firestoreRefundRecoveryAdapter';
import { FirestoreSaleClaimAdapter } from './adapters/firestoreSaleClaimAdapter';
import { FirestoreWebhookEventLog } from './adapters/firestoreWebhookEventLog';
import { StripeActivityAdapter } from './adapters/stripeActivityAdapter';
import { StripeBillingGatewayAdapter } from './adapters/stripeBillingGatewayAdapter';
import { StripeConnectMarketplaceAdapter } from './adapters/stripeConnectMarketplaceAdapter';
import { StripeDisputeGatewayAdapter } from './adapters/stripeDisputeGatewayAdapter';
import { StripePaymentGatewayAdapter } from './adapters/stripePaymentGatewayAdapter';
import { StripePayoutTransferAdapter } from './adapters/stripePayoutTransferAdapter';
import type { MarketplaceAccountPort } from './ports/marketplaceAccountPort';
import type { PaymentGatewayPort } from './ports/paymentGatewayPort';
import type { ProviderActivityPort } from './ports/providerActivityPort';
import type { TransactionRepositoryPort } from './ports/transactionRepositoryPort';
import { BillingService } from './services/billingService';
import { CheckoutService } from './services/checkoutService';
import { DebtService } from './services/debtService';
import { DisputeService } from './services/disputeService';
import { PaymentAccountService } from './services/paymentAccountService';
import { PartnerShareService } from './services/partnerShareService';
import { PaymentCheckService } from './services/paymentCheckService';
import { PayoutReleaseService } from './services/payoutReleaseService';
import { PayoutService } from './services/payoutService';
import { PurchaseChargeService } from './services/purchaseChargeService';
import { RefundPixPaymentService } from './services/refundPixPaymentService';
import { RefundRecoveryInspector } from './services/refundRecoveryInspector';
import { RefundRecoveryService } from './services/refundRecoveryService';
import { SaleClaimService } from './services/saleClaimService';
import { StripePaymentService } from './services/stripePaymentService';
import { StripeWatchService } from './services/stripeWatchService';
import { WebhookEventService } from './services/webhookEventService';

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

export const purchaseChargeService = new PurchaseChargeService(
  paymentGatewayAdapter,
  transactionRepository
);

export const stripePaymentService = new StripePaymentService(
  paymentGatewayAdapter,
  transactionRepository,
  paymentAccountService,
  new FirestorePlanNumberAdapter()
);

const payoutEntryRepository = new FirestorePayoutEntryAdapter();

export const payoutService = new PayoutService(
  payoutEntryRepository,
  debtService,
  paymentGatewayAdapter
);

export const payoutReleaseService = new PayoutReleaseService(
  payoutEntryRepository,
  new StripePayoutTransferAdapter(),
  paymentAccountService,
  debtService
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
  transactionRepository,
  payoutEntryRepository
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

export const partnerShareService = new PartnerShareService(
  refundRecoveryRepository,
  payoutEntryRepository,
  debtService
);

export const disputeService = new DisputeService(
  new FirestoreDisputeAdapter(),
  new StripeDisputeGatewayAdapter()
);

const webhookEventLog = new FirestoreWebhookEventLog();
const paymentMonitor = new FirestorePaymentMonitorAdapter();
export const providerActivity: ProviderActivityPort = new StripeActivityAdapter();

export const webhookEventService = new WebhookEventService(webhookEventLog);
export const stripeWatchService = new StripeWatchService(
  paymentMonitor,
  providerActivity,
  webhookEventLog
);
export const paymentCheckService = new PaymentCheckService(paymentMonitor, providerActivity);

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
