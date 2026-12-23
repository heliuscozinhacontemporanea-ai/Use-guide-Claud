import type {
  AppFailureInput,
  AppFailureRefund,
  CaseDetail,
  CasePageView,
  CaseSummary,
  CaseView,
  ConsoleSearchResult,
  ContactInput,
  ForwardInput,
  ManualReturnInput,
  PurchaseRecord,
  PurchaseRef,
  RecordReadReason,
  ReopenReason,
  ReplyInput,
  ReturnRequestInput,
} from '../types/casework';

/** Ação num atendimento: como ele ficou, ou `null` se foi para uma fila que a pessoa não vê. */
export type CaseActionResult = Promise<CaseDetail | null>;

/** Falha: erro com o `code` estável do servidor (§10.2). */
export interface CaseworkApiPort {
  search(text: string): Promise<ConsoleSearchResult>;
  /** Fica na Auditoria: chamar uma vez por ficha aberta. */
  openRecord(ref: PurchaseRef, reason?: RecordReadReason): Promise<PurchaseRecord>;
  listCases(view: CaseView, page: { limit: number; cursor?: string }): Promise<CasePageView>;
  /** Fica na Auditoria: chamar uma vez por atendimento aberto. */
  getCase(id: string): Promise<CaseDetail>;
  claim(id: string): CaseActionResult;
  release(id: string): CaseActionResult;
  reply(id: string, input: ReplyInput): CaseActionResult;
  forward(id: string, input: ForwardInput): CaseActionResult;
  reopen(id: string, reason: ReopenReason): CaseActionResult;
  askReturn(id: string, input: ReturnRequestInput): CaseActionResult;
  returnByTeam(id: string, input: ManualReturnInput): CaseActionResult;
  reportFailure(id: string, note: string): CaseActionResult;
  fixIncident(id: string, note: string): CaseActionResult;
  refundAppFailure(id: string, input: AppFailureInput): Promise<AppFailureRefund>;
  recordContact(ref: PurchaseRef, input: ContactInput): Promise<CaseSummary>;
}
