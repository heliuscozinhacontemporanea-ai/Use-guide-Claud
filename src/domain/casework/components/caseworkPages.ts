import { createPageStack } from '../../../ui/hooks/pageStack';
import type { PurchaseRef, PurchaseRow, RecordReadReason } from '../types/casework';

/** Páginas de decisão sobre um atendimento já aberto. */
export type CaseDecisionView =
  | 'reply'
  | 'forward'
  | 'askReturn'
  | 'manualReturn'
  | 'refund'
  | 'incident'
  | 'fix'
  | 'reopen'
  // Reembolso recusado (D56).
  | 'decidePix'
  | 'declinePix'
  | 'payPix'
  | 'pixKeyProblem'
  // Compra contestada no banco (D56).
  | 'defendDispute'
  | 'acceptDispute'
  | 'concludeDispute'
  // Conferência com o Stripe (D56).
  | 'cancelPurchase'
  | 'keepPurchase'
  | 'payPartner'
  | 'returnPayment';

export type CaseworkPage =
  | { view: 'case'; id: string }
  | { view: 'record'; purchase: PurchaseRef; reason?: RecordReadReason }
  | { view: 'openReason'; purchase: PurchaseRow }
  | { view: 'contact'; purchase: PurchaseRow }
  | { view: CaseDecisionView; id: string };

/** Atendimento, ficha da compra e decisões, abertos por cima de Casos, da Busca ou do Início. */
export const caseworkPages = createPageStack<CaseworkPage>('casework');

/** Vindo da ficha para o caso de onde ela foi aberta (ou o contrário), volta em vez de empilhar de novo. */
function openOrGoBack(page: CaseworkPage, same: (below: CaseworkPage) => boolean): void {
  const below = caseworkPages.getPages().at(-2);
  if (below && same(below)) caseworkPages.back();
  else caseworkPages.push(page);
}

export function openCasePage(id: string): void {
  openOrGoBack({ view: 'case', id }, (below) => below.view === 'case' && below.id === id);
}

export function openRecordPage({ type, id }: PurchaseRef): void {
  openOrGoBack(
    { view: 'record', purchase: { type, id } },
    (below) => below.view === 'record' && below.purchase.id === id
  );
}
