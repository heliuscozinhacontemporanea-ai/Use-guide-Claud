import { FirebaseStaffIdentity } from './adapters/firebaseStaffIdentity';
import { FirestoreStaffStore } from './adapters/firestoreStaffStore';
import { HmacInviteToken } from './adapters/hmacInviteToken';
import type { StaffStorePort } from './ports/staffStorePort';
import { StaffActorService } from './services/staffActorService';
import { StaffGrantService } from './services/staffGrantService';
import { StaffGroupService } from './services/staffGroupService';
import { StaffHandoverService } from './services/staffHandoverService';
import { StaffInviteService } from './services/staffInviteService';
import { StaffMemberService } from './services/staffMemberService';
import { StaffOwnerService } from './services/staffOwnerService';
import { StaffReviewService } from './services/staffReviewService';
import { StaffTargetLabelService } from './services/staffTargetLabelService';

let store: StaffStorePort | null = null;
let identity: FirebaseStaffIdentity | null = null;
let actors: StaffActorService | null = null;
let invites: StaffInviteService | null = null;
let grants: StaffGrantService | null = null;
let groups: StaffGroupService | null = null;
let members: StaffMemberService | null = null;
let owners: StaffOwnerService | null = null;
let targetLabels: StaffTargetLabelService | null = null;
let reviews: StaffReviewService | null = null;
let handovers: StaffHandoverService | null = null;

/** Composição interna (lazy): nada abre conexão nem lê segredo na importação (§2.2). */
function staffStore(): StaffStorePort {
  store ??= new FirestoreStaffStore();
  return store;
}

function staffIdentity(): FirebaseStaffIdentity {
  identity ??= new FirebaseStaffIdentity();
  return identity;
}

export function getStaffActorService(): StaffActorService {
  actors ??= new StaffActorService(staffStore());
  return actors;
}

export function getStaffInviteService(): StaffInviteService {
  invites ??= new StaffInviteService(staffStore(), staffIdentity(), new HmacInviteToken());
  return invites;
}

export function getStaffGrantService(): StaffGrantService {
  grants ??= new StaffGrantService(staffStore());
  return grants;
}

export function getStaffGroupService(): StaffGroupService {
  groups ??= new StaffGroupService(staffStore());
  return groups;
}

export function getStaffMemberService(): StaffMemberService {
  members ??= new StaffMemberService(staffStore(), staffIdentity());
  return members;
}

export function getStaffOwnerService(): StaffOwnerService {
  owners ??= new StaffOwnerService(staffStore(), staffIdentity());
  return owners;
}

export function getStaffTargetLabelService(): StaffTargetLabelService {
  targetLabels ??= new StaffTargetLabelService(staffStore());
  return targetLabels;
}

export function getStaffReviewService(): StaffReviewService {
  reviews ??= new StaffReviewService(staffStore());
  return reviews;
}

export function getStaffHandoverService(): StaffHandoverService {
  handovers ??= new StaffHandoverService(staffStore());
  return handovers;
}
