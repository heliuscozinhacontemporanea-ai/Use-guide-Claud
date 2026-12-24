import {
  type CasePurchaseSubject,
  type CasePurchaseType,
  listSubjectCasesUseCase,
  type SupportCase,
} from '../../../../domain/casework';
import { type SupportPurchase, unitsOf } from '../supportPurchase';
import type { DeskPerson } from './caseDeskView';

export interface CaseRow {
  id: string;
  code: string;
  topic: SupportCase['topic'];
  state: SupportCase['state'];
  createdAt: string;
}

/** Compra numa linha da busca: o que basta para reconhecer, sem abrir a ficha. */
export interface PurchaseRow {
  type: CasePurchaseType;
  id: string;
  code: string;
  title: string;
  startsAt: string | null;
  timeZone: string | null;
  status: string;
  /** Ingressos ou pessoas. */
  units: number;
  matchedTicket: {
    position: number;
    status: string;
    holder: DeskPerson | null;
    transferred: boolean;
  } | null;
  cases: CaseRow[];
}

export const toCaseRow = ({ id, code, topic, state, createdAt }: SupportCase): CaseRow => ({
  id,
  code,
  topic,
  state,
  createdAt,
});

/** Os incidentes ficam de fora: quem atende vê o atendimento, e o incidente está dentro dele. */
export async function caseRowsOf(subject: CasePurchaseSubject): Promise<CaseRow[]> {
  const cases = await listSubjectCasesUseCase(subject.type, subject.id);
  return cases.filter((item) => item.topic !== 'app_failure').map(toCaseRow);
}

export function purchaseRowOf(
  purchase: SupportPurchase,
  cases: CaseRow[],
  matchedTicket: PurchaseRow['matchedTicket'] = null
): PurchaseRow {
  const { subject } = purchase;
  return {
    type: subject.type,
    id: subject.id,
    code: subject.code,
    title: subject.title,
    startsAt: subject.startsAt,
    timeZone: subject.timeZone,
    status: purchase.type === 'ticket_order' ? purchase.order.status : purchase.booking.status,
    units: unitsOf(purchase),
    matchedTicket,
    cases,
  };
}
