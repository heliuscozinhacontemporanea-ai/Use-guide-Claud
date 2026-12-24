import {
  Ban,
  CircleHelp,
  Compass,
  CreditCard,
  HandCoins,
  type LucideIcon,
  RotateCcw,
  Scale,
  Store,
  Ticket,
  Wrench,
} from 'lucide-react';
import type { CaseTopic, PurchaseRow } from '../types/casework';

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
};

/** O mesmo ícone de ingresso e de reserva do perfil no app. */
export function purchaseIcon(type: PurchaseRow['type']): LucideIcon {
  return type === 'booking' ? Compass : Ticket;
}
