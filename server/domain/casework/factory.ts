import { FirestoreCaseStore } from './adapters/firestoreCaseStore';
import type { CaseStorePort } from './ports/caseStorePort';
import { CaseDeskService } from './services/caseDeskService';
import { CaseRecoveryService } from './services/caseRecoveryService';
import { CaseRefundService } from './services/caseRefundService';
import { CaseReturnService } from './services/caseReturnService';
import { CaseService } from './services/caseService';

let store: CaseStorePort | null = null;
let cases: CaseService | null = null;
let desk: CaseDeskService | null = null;
let returns: CaseReturnService | null = null;
let refunds: CaseRefundService | null = null;
let recoveries: CaseRecoveryService | null = null;

/** Composição interna (lazy): nada abre conexão na importação (§2.2). */
function caseStore(): CaseStorePort {
  store ??= new FirestoreCaseStore();
  return store;
}

export function getCaseService(): CaseService {
  cases ??= new CaseService(caseStore());
  return cases;
}

export function getCaseDeskService(): CaseDeskService {
  desk ??= new CaseDeskService(caseStore());
  return desk;
}

export function getCaseReturnService(): CaseReturnService {
  returns ??= new CaseReturnService(caseStore());
  return returns;
}

export function getCaseRefundService(): CaseRefundService {
  refunds ??= new CaseRefundService(caseStore());
  return refunds;
}

export function getCaseRecoveryService(): CaseRecoveryService {
  recoveries ??= new CaseRecoveryService(caseStore());
  return recoveries;
}
