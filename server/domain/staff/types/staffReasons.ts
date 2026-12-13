/**
 * Motivos de lista fechada das decisões de acesso (AGENTS.md §7.10 A09). A nota é opcional e fica só na
 * Auditoria. Os textos estão no namespace `console` da tela.
 */
export const GRANT_PROPOSAL_REASONS = [
  'newMember',
  'roleChange',
  'coverage',
  'project',
  'other',
] as const;
export const GRANT_REJECTION_REASONS = [
  'notNeeded',
  'insufficientJustification',
  'separationOfDuties',
  'other',
] as const;
export const GRANT_APPROVAL_REASONS = ['justified', 'other'] as const;
export const GRANT_REVOCATION_REASONS = [
  'roleChange',
  'leftGroup',
  'noLongerNeeded',
  'security',
  'policyViolation',
  'other',
] as const;
export const OFFBOARDING_REASONS = [
  'leftCompany',
  'contractEnded',
  'security',
  'policyViolation',
  'other',
] as const;
export const INVITE_REVOCATION_REASONS = ['wrongEmail', 'notNeeded', 'security', 'other'] as const;
/**
 * Revisão trimestral (D45): "Manter" é um toque, com o motivo fixo `stillNeeded`; o fim sozinho, no
 * fim da revisão, grava `notReviewed`. "Tirar" usa os motivos de revogação.
 */
export const GRANT_REVIEW_REASONS = ['stillNeeded', 'notReviewed'] as const;

export type GrantProposalReason = (typeof GRANT_PROPOSAL_REASONS)[number];
export type GrantRejectionReason = (typeof GRANT_REJECTION_REASONS)[number];
export type GrantApprovalReason = (typeof GRANT_APPROVAL_REASONS)[number];
export type GrantRevocationReason = (typeof GRANT_REVOCATION_REASONS)[number];
export type OffboardingReason = (typeof OFFBOARDING_REASONS)[number];
export type InviteRevocationReason = (typeof INVITE_REVOCATION_REASONS)[number];
export type GrantReviewReason = (typeof GRANT_REVIEW_REASONS)[number];
