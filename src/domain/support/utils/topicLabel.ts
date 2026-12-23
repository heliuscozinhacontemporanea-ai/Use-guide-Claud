import type { SupportCase, SupportPurchaseType, SupportTopic } from '../types/supportCase';

/** Em evento, o parceiro é o organizador. */
export function topicLabelKey(topic: SupportCase['topic'], type: SupportPurchaseType): string {
  const event = topic === 'partner_problem' && type === 'ticket_order';
  return `supportCases.topics.${event ? 'partner_problem_event' : topic}`;
}

const BOOKING: readonly SupportTopic[] = ['payment', 'refund', 'partner_problem', 'other'];

/** Os assuntos de cada lado da venda (D54): quem vendeu fala do repasse; reserva não tem ingresso. */
export function topicsFor(
  role: 'buyer' | 'seller',
  type: SupportPurchaseType
): readonly SupportTopic[] {
  if (role === 'seller') return ['payout', 'other'];
  return type === 'ticket_order' ? ['ticket_missing', ...BOOKING] : BOOKING;
}
