import { jsonBody, staffApiRequest } from '../../../shared/infrastructure/firebase/staffApiFetch';
import type { CaseActionResult, CaseworkApiPort } from '../ports/caseworkApiPort';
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

const post = <T>(path: string, body: unknown = {}) =>
  staffApiRequest<T>(path, jsonBody('POST', body));

const casePath = (id: string, action?: string) =>
  `/cases/${encodeURIComponent(id)}${action ? `/${action}` : ''}`;

export class HttpCaseworkApi implements CaseworkApiPort {
  // O texto da busca vai no corpo: um nome ou telefone nunca entra no endereço (§7.5).
  search(text: string): Promise<ConsoleSearchResult> {
    return post('/searches', { text });
  }

  openRecord({ type, id }: PurchaseRef, reason?: RecordReadReason): Promise<PurchaseRecord> {
    return post('/record-openings', { type, id, ...(reason ? { reason } : {}) });
  }

  listCases(view: CaseView, page: { limit: number; cursor?: string }): Promise<CasePageView> {
    const params = new URLSearchParams({ view, limit: String(page.limit) });
    if (page.cursor) params.set('cursor', page.cursor);
    return staffApiRequest(`/cases?${params.toString()}`);
  }

  getCase(id: string): Promise<CaseDetail> {
    return staffApiRequest(casePath(id));
  }

  claim(id: string): CaseActionResult {
    return post(casePath(id, 'claim'));
  }

  release(id: string): CaseActionResult {
    return post(casePath(id, 'release'));
  }

  reply(id: string, input: ReplyInput): CaseActionResult {
    return post(casePath(id, 'replies'), input);
  }

  forward(id: string, input: ForwardInput): CaseActionResult {
    return post(casePath(id, 'forward'), input);
  }

  reopen(id: string, reason: ReopenReason): CaseActionResult {
    return post(casePath(id, 'reopen'), { reason });
  }

  askReturn(id: string, input: ReturnRequestInput): CaseActionResult {
    return post(casePath(id, 'return-requests'), input);
  }

  returnByTeam(id: string, input: ManualReturnInput): CaseActionResult {
    return post(casePath(id, 'manual-return'), input);
  }

  reportFailure(id: string, note: string): CaseActionResult {
    return post(casePath(id, 'incidents'), { note });
  }

  fixIncident(id: string, note: string): CaseActionResult {
    return post(casePath(id, 'fix'), { note });
  }

  refundAppFailure(id: string, input: AppFailureInput): Promise<AppFailureRefund> {
    return post(casePath(id, 'app-failure-refunds'), input);
  }

  retryRefund(id: string): Promise<RefundRetry> {
    return post(casePath(id, 'refund-retries'));
  }

  requestPix(id: string): CaseActionResult {
    return post(casePath(id, 'pix-requests'));
  }

  decidePix(id: string, decision: PixDecision): CaseActionResult {
    return post(casePath(id, 'pix-decisions'), decision);
  }

  revealPixKey(id: string): Promise<RevealedPixKey> {
    return post(casePath(id, 'pix-key-readings'));
  }

  askAnotherPixKey(id: string, reason: PixKeyProblem): CaseActionResult {
    return post(casePath(id, 'pix-key-problems'), { reason });
  }

  markPaidByPix(id: string, transactionCode: string): CaseActionResult {
    return post(casePath(id, 'pix-payments'), { transactionCode });
  }

  sendDisputeDefense(id: string, addition: string): CaseActionResult {
    return post(casePath(id, 'dispute-defenses'), { addition });
  }

  acceptDispute(id: string, input: DisputeAcceptInput): CaseActionResult {
    return post(casePath(id, 'dispute-acceptances'), input);
  }

  concludeDispute(id: string, input: DisputeConcludeInput): CaseActionResult {
    return post(casePath(id, 'dispute-conclusions'), input);
  }

  cancelRefundedPurchase(id: string, input: OutsideRefundInput): CaseActionResult {
    return post(casePath(id, 'outside-refund-cancellations'), input);
  }

  keepRefundedPurchase(id: string, input: OutsideRefundInput): CaseActionResult {
    return post(casePath(id, 'outside-refund-coverages'), input);
  }

  payPartnerByPix(id: string, input: OutsideRefundInput): CaseActionResult {
    return post(casePath(id, 'partner-pix-payments'), input);
  }

  returnPayment(id: string, note: string): CaseActionResult {
    return post(casePath(id, 'payment-returns'), { note });
  }

  recordContact({ type, id }: PurchaseRef, input: ContactInput): Promise<CaseSummary> {
    return post('/cases', { type, id, ...input });
  }
}
