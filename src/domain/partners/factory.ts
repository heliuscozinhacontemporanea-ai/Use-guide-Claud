import { ApiListingClaimAdapter } from './adapters/apiListingClaimAdapter';
import type { ListingClaimPort } from './ports/listingClaimPort';
import { ApiListingPlanAdapter } from './adapters/apiListingPlanAdapter';
import { ApiPartnerHomeAdapter } from './adapters/apiPartnerHomeAdapter';
import { ApiListingVerificationAdapter } from './adapters/apiListingVerificationAdapter';
import { ApiPartnerAdapter } from './adapters/apiPartnerAdapter';
import { ApiPartnerContentAdapter } from './adapters/apiPartnerContentAdapter';
import { LocalPanelSegmentsMemoryAdapter } from './adapters/localPanelSegmentsMemoryAdapter';
import type { ListingPlanPort } from './ports/listingPlanPort';
import type { ListingVerificationPort } from './ports/listingVerificationPort';
import { PartnerPort } from './ports/partnerPort';
import { PartnerContentPort } from './ports/partnerContentPort';
import type { PartnerHomePort } from './ports/partnerHomePort';
import type { PanelSegmentsMemoryPort } from './ports/panelSegmentsMemoryPort';

export const partnerAdapter: PartnerPort = new ApiPartnerAdapter();
export const partnerContentAdapter: PartnerContentPort = new ApiPartnerContentAdapter();
export const listingVerificationAdapter: ListingVerificationPort =
  new ApiListingVerificationAdapter();
export const listingClaimAdapter: ListingClaimPort = new ApiListingClaimAdapter();
export const listingPlanAdapter: ListingPlanPort = new ApiListingPlanAdapter();
export const partnerHomeAdapter: PartnerHomePort = new ApiPartnerHomeAdapter();
export const panelSegmentsMemory: PanelSegmentsMemoryPort = new LocalPanelSegmentsMemoryAdapter();
