import {
  Ban,
  Building2,
  CircleHelp,
  Compass,
  CreditCard,
  HandCoins,
  Landmark,
  type LucideIcon,
  RotateCcw,
  Scale,
  Store,
  Ticket,
  Wrench,
} from 'lucide-react';
import type { CaseSubject, CaseTopic } from '../types/casework';

/** Os mesmos ícones de "Pedir ajuda" no app. */
export const TOPIC_ICON: Record<CaseTopic, LucideIcon> = {
  ticket_missing: Ticket,
  payment: CreditCard,
  refund: RotateCcw,
  partner_problem: Store,
  payout: HandCoins,
  other: CircleHelp,
  app_failure: Wrench,
  refund_rejected: Ban,
  dispute: Scale,
  deposit_refused: Landmark,
};

/** O mesmo ícone de ingresso e de reserva do perfil no app; a conta de recebimento é de uma empresa. */
export function subjectIcon(type: CaseSubject['type']): LucideIcon {
  if (type === 'payment_account') return Building2;
  return type === 'booking' ? Compass : Ticket;
}
