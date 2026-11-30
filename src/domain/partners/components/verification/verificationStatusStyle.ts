import type { ListingVerificationView } from '../../types/listingVerification';

export const VERIFICATION_STATUS_STYLE: Record<ListingVerificationView['status'], string> = {
  not_submitted: 'bg-surface text-ink-muted border-line',
  pending: 'bg-warn-soft text-warn border-warn-line',
  approved: 'bg-success-soft text-success border-success-line',
  rejected: 'bg-danger-soft text-danger border-danger-line',
};
