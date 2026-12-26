import type { CaseActionResult, CaseworkApiPort } from '../ports/caseworkApiPort';
import type {
  AppFailureRefund,
  CaseDetail,
  CasePageView,
  CaseSummary,
  CaseView,
  ConsoleSearchResult,
  PurchaseRecord,
  RefundRetry,
  RevealedPixKey,
} from '../types/casework';
import { caseDetail, caseSummary, purchaseRecord } from './inMemoryCaseworkFixtures';

/**
 * Busca e Casos em memória, só para testes (AGENTS.md §2.2 item 7): devolve os dados dos campos públicos e
 * guarda cada chamada em `calls`, com o que foi enviado.
 */
export class InMemoryCaseworkApi implements CaseworkApiPort {
  result: ConsoleSearchResult = { purchases: [], cases: [], people: [] };
  record: PurchaseRecord = purchaseRecord();
  detail: CaseDetail = caseDetail();
  /** O que uma ação devolve; `null` é o caso fora do alcance da pessoa. */
  after: CaseDetail | null = caseDetail();
  refundOutcome: AppFailureRefund['outcome'] = 'refunded';
  retryOutcome: RefundRetry['outcome'] = 'waiting_bank';
  pixKey: RevealedPixKey = {
    kind: 'email',
    value: 'ana@exemplo.com',
    holderName: 'Ana Souza',
    visibleForSeconds: 300,
  };
  contact: CaseSummary = caseSummary({ id: 'case-new' });
  /** Páginas de cada lista, em ordem; o cursor é o número da próxima. */
  lists: Partial<Record<CaseView, CaseSummary[][]>> = {};
  readonly calls: { method: keyof CaseworkApiPort; args: unknown[] }[] = [];
  private failures: string[] = [];

  failNext(...codes: string[]): void {
    this.failures.push(...codes);
  }

  callsTo(method: keyof CaseworkApiPort): unknown[][] {
    return this.calls.filter((call) => call.method === method).map((call) => call.args);
  }

  search(...args: [string]): Promise<ConsoleSearchResult> {
    return this.answer('search', args, () => this.result);
  }

  openRecord(...args: Parameters<CaseworkApiPort['openRecord']>): Promise<PurchaseRecord> {
    return this.answer('openRecord', args, () => this.record);
  }

  listCases(...args: Parameters<CaseworkApiPort['listCases']>): Promise<CasePageView> {
    const [view, { cursor }] = args;
    return this.answer('listCases', args, () => {
      const pages = this.lists[view] ?? [];
      const index = Number(cursor ?? 0);
      return {
        cases: pages[index] ?? [],
        nextCursor: index + 1 < pages.length ? String(index + 1) : null,
      };
    });
  }

  getCase(...args: [string]): Promise<CaseDetail> {
    return this.answer('getCase', args, () => this.detail);
  }

  claim = this.action('claim');
  release = this.action('release');
  reply = this.action('reply');
  forward = this.action('forward');
  reopen = this.action('reopen');
  askReturn = this.action('askReturn');
  returnByTeam = this.action('returnByTeam');
  reportFailure = this.action('reportFailure');
  fixIncident = this.action('fixIncident');
  requestPix = this.action('requestPix');
  decidePix = this.action('decidePix');
  askAnotherPixKey = this.action('askAnotherPixKey');
  markPaidByPix = this.action('markPaidByPix');
  sendDisputeDefense = this.action('sendDisputeDefense');
  acceptDispute = this.action('acceptDispute');
  concludeDispute = this.action('concludeDispute');
  cancelRefundedPurchase = this.action('cancelRefundedPurchase');
  keepRefundedPurchase = this.action('keepRefundedPurchase');
  payPartnerByPix = this.action('payPartnerByPix');
  returnPayment = this.action('returnPayment');

  retryRefund(...args: [string]): Promise<RefundRetry> {
    return this.answer('retryRefund', args, () => ({
      case: this.after,
      outcome: this.retryOutcome,
    }));
  }

  revealPixKey(...args: [string]): Promise<RevealedPixKey> {
    return this.answer('revealPixKey', args, () => this.pixKey);
  }

  refundAppFailure(
    ...args: Parameters<CaseworkApiPort['refundAppFailure']>
  ): Promise<AppFailureRefund> {
    return this.answer('refundAppFailure', args, () => ({
      case: this.after,
      outcome: this.refundOutcome,
    }));
  }

  recordContact(...args: Parameters<CaseworkApiPort['recordContact']>): Promise<CaseSummary> {
    return this.answer('recordContact', args, () => this.contact);
  }

  private action(method: keyof CaseworkApiPort) {
    return (...args: unknown[]): CaseActionResult => this.answer(method, args, () => this.after);
  }

  private async answer<T>(
    method: keyof CaseworkApiPort,
    args: unknown[],
    value: () => T
  ): Promise<T> {
    this.calls.push({ method, args });
    const code = this.failures.shift();
    if (code) throw Object.assign(new Error(code), { code });
    return structuredClone(value());
  }
}
