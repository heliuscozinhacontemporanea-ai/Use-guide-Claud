import type {
  SupportCase,
  SupportConversation,
  SupportPurchaseType,
  SupportTopic,
} from '../types/supportCase';

/** Em evento, o parceiro é o organizador. */
export function topicLabelKey(
  topic: SupportCase['topic'],
  type: SupportCase['subject']['type']
): string {
  const event = topic === 'partner_problem' && type === 'ticket_order';
  return `supportCases.topics.${event ? 'partner_problem_event' : topic}`;
}

/** Do que a conversa trata: a compra, o ingresso recebido ou a conta de recebimento. */
export function aboutKey({ role, subject }: Pick<SupportCase, 'role' | 'subject'>): string {
  const about =
    subject.type === 'payment_account'
      ? 'aboutAccount'
      : role === 'receiver'
        ? 'aboutTicket'
        : 'aboutPurchase';
  return `supportCases.conversation.${about}`;
}

/** O primeiro balão. Quando quem abre é o app, a pessoa ainda não pediu nada (D56). */
export function openingKey({ topic, messages }: SupportConversation): string {
  const told = messages.some((message) => message.from === 'person');
  let opening = 'received';
  if (topic === 'dispute') opening = told ? 'disputeReceived' : 'disputeStart';
  if (topic === 'deposit_refused' && !told) opening = 'depositStart';
  if (topic === 'payout_refused' && !told) opening = 'payoutStart';
  return `supportCases.conversation.${opening}`;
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
