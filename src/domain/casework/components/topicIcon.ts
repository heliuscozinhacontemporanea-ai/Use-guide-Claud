import {
  Activity,
  Ban,
  Banknote,
  Building2,
  CircleHelp,
  CirclePause,
  CircleSlash,
  Compass,
  CreditCard,
  HandCoins,
  Landmark,
  type LucideIcon,
  Percent,
  RotateCcw,
  Scale,
  Store,
  Ticket,
  Undo2,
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
  partner_pix: Banknote,
  dispute: Scale,
  deposit_refused: Landmark,
  refund_outside_app: Undo2,
  payment_unmatched: CircleSlash,
  stripe_events: Activity,
  stripe_fees: Percent,
  payout_refused: CirclePause,
};

/** O mesmo ícone de ingresso e de reserva do perfil no app; a conta de recebimento é de uma empresa. */
export function subjectIcon(type: CaseSubject['type']): LucideIcon {
  if (type === 'payment_account') return Building2;
  if (type === 'system') return Activity;
  return type === 'booking' ? Compass : Ticket;
}
