import type {
  AppFailureInput,
  AppFailureRefund,
  CaseDetail,
  CasePageView,
  CaseSummary,
  CaseView,
  ConsoleSearchResult,
  ContactInput,
  DisputeAcceptInput,
  DisputeConcludeInput,
  ForwardInput,
  ManualReturnInput,
  PixDecision,
  PixKeyProblem,
  OutsideRefundInput,
  PurchaseRecord,
  PurchaseRef,
  RecordReadReason,
  RefundRetry,
  ReopenReason,
  ReplyInput,
  ReturnRequestInput,
  RevealedPixKey,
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
  /** Nova devolução pelo Stripe (D56). */
  retryRefund(id: string): Promise<RefundRetry>;
  requestPix(id: string): CaseActionResult;
  decidePix(id: string, decision: PixDecision): CaseActionResult;
  /** Cada chamada fica na Auditoria: só quando a pessoa pede para ver. */
  revealPixKey(id: string): Promise<RevealedPixKey>;
  askAnotherPixKey(id: string, reason: PixKeyProblem): CaseActionResult;
  markPaidByPix(id: string, transactionCode: string): CaseActionResult;
  /** Contestação no banco (D56): `addition` vai junto da prova que o sistema montou. */
  sendDisputeDefense(id: string, addition: string): CaseActionResult;
  acceptDispute(id: string, input: DisputeAcceptInput): CaseActionResult;
  concludeDispute(id: string, input: DisputeConcludeInput): CaseActionResult;
  cancelRefundedPurchase(id: string, input: OutsideRefundInput): CaseActionResult;
  keepRefundedPurchase(id: string, input: OutsideRefundInput): CaseActionResult;
  /** A compra continua valendo e a parte do parceiro sai por Pix, com duas pessoas (D57). */
  payPartnerByPix(id: string, input: OutsideRefundInput): CaseActionResult;
  returnPayment(id: string, note: string): CaseActionResult;
  recordContact(ref: PurchaseRef, input: ContactInput): Promise<CaseSummary>;
}
