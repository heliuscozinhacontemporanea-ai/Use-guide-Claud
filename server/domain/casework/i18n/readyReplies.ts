import type { Locale } from '../../../shared/kernel/locale';
import type { CaseCauseCode } from '../types/caseCauses';
import type { SupportCase } from '../types/supportCase';

/** Resposta pronta no idioma de quem pediu ajuda (§12.5); a equipe pode mudar o texto antes de enviar. */
export interface ReadyReply {
  id: ReadyReplyId;
  text: string;
}

export const READY_REPLY_IDS = [
  'not_transferred',
  'link_expired',
  'link_pending',
  'with_other',
  'show_at_door',
  'payment_confirming',
  'payment_not_done',
  'refund_on_the_way',
  'refund_sent',
  'payout_reason',
  'fixing',
] as const;
export type ReadyReplyId = (typeof READY_REPLY_IDS)[number];

interface ReplyTexts {
  ready: Record<ReadyReplyId, string>;
  returnRequest: string;
  ticket: string;
  theTicket: string;
}

const TEXTS: Record<Locale, ReplyTexts> = {
  'pt-BR': {
    ticket: 'O ingresso {{position}}',
    theTicket: 'O ingresso',
    ready: {
      not_transferred:
        '{{ticket}} ainda está com você. Para a outra pessoa ver no app, abra o ingresso, toque em Transferir e informe o @. Sem conta no Use Guide? Crie um link, que vale 30 minutos. Se entrarem juntos, você também pode mostrar os QR Codes na entrada.',
      link_expired:
        'Oi! O link de {{ticketLower}} venceu: ele vale 30 minutos. Abra a compra {{code}}, crie outro link e peça para a pessoa abrir logo.',
      link_pending:
        'Oi! O link de {{ticketLower}} já foi criado e ainda vale. Falta a outra pessoa abrir o link e aceitar com a conta dela.',
      with_other:
        'Oi! {{ticket}} está com {{username}} desde {{date}}. Peça para a pessoa entrar no app com essa conta e abrir "Ingressos".',
      show_at_door:
        'Oi! O prazo para transferir terminou, mas a entrada está garantida: mostre você mesmo os QR Codes da compra {{code}} na entrada.',
      payment_confirming:
        'Oi! O pagamento da compra {{code}} ainda está sendo confirmado. Assim que o banco responder, a compra aparece no app e você recebe um aviso. Não precisa pagar de novo.',
      payment_not_done:
        'Oi! O pagamento da compra {{code}} não foi concluído, e nada ficou cobrado. Se aparecer algum valor no banco, ele volta sozinho.',
      refund_on_the_way:
        'Oi! O reembolso da compra {{code}} já foi pedido e está a caminho. Pix costuma voltar no mesmo dia; no cartão, depende do banco e pode aparecer na próxima fatura.',
      refund_sent:
        'Oi! O reembolso da compra {{code}} saiu em {{date}}, no valor de {{amount}}. No cartão, ele aparece na fatura conforme o banco.',
      payout_reason:
        'Oi! Vimos o repasse da compra {{code}}. O motivo está no extrato, e o valor segue assim que a pendência for resolvida.',
      fixing:
        'Oi! O problema é nosso, e a equipe técnica já está cuidando dele. Avisamos você por aqui. Se não der para resolver antes do início, devolvemos o valor inteiro.',
    },
    returnRequest:
      'Oi! Quem comprou o ingresso {{position}} de {{title}} diz que ele foi enviado para a pessoa errada e pede de volta. Se foi engano, toque em "Devolver ingresso". Se o ingresso é seu, conte aqui como você o recebeu. Sem resposta até {{due}}, a equipe pode devolver o ingresso para quem comprou.',
  },
  en: {
    ticket: 'Ticket {{position}}',
    theTicket: 'The ticket',
    ready: {
      not_transferred:
        '{{ticket}} is still with you. For the other person to see it in the app, open the ticket, tap Transfer and enter their @. No Use Guide account? Create a link, valid for 30 minutes. If you arrive together, you can also show the QR codes at the entrance.',
      link_expired:
        'Hi! The link for {{ticketLower}} has expired: it is valid for 30 minutes. Open purchase {{code}}, create a new link and ask the person to open it right away.',
      link_pending:
        'Hi! The link for {{ticketLower}} was created and is still valid. The other person needs to open it and accept with their own account.',
      with_other:
        'Hi! {{ticket}} has been with {{username}} since {{date}}. Ask the person to sign in with that account and open "Tickets".',
      show_at_door:
        'Hi! The deadline to transfer has passed, but your entry is guaranteed: show the QR codes of purchase {{code}} yourself at the entrance.',
      payment_confirming:
        'Hi! The payment for purchase {{code}} is still being confirmed. As soon as the bank replies, the purchase shows up in the app and you get a notification. There is no need to pay again.',
      payment_not_done:
        'Hi! The payment for purchase {{code}} was not completed, and nothing was charged. If you see an amount at your bank, it goes back on its own.',
      refund_on_the_way:
        'Hi! The refund for purchase {{code}} was requested and is on its way. Pix usually returns the same day; on a card, it depends on the bank and may show up on the next statement.',
      refund_sent:
        'Hi! The refund for purchase {{code}} went out on {{date}}, for {{amount}}. On a card, it shows up on the statement according to the bank.',
      payout_reason:
        'Hi! We checked the payout for purchase {{code}}. The reason is on your statement, and the amount moves forward as soon as the pending item is solved.',
      fixing:
        "Hi! The problem is on our side, and the technical team is already on it. We'll let you know here. If it can't be solved before the start, we refund the full amount.",
    },
    returnRequest:
      'Hi! The person who bought ticket {{position}} for {{title}} says it was sent to the wrong person and is asking for it back. If it was a mistake, tap "Return ticket". If the ticket is yours, tell us here how you got it. Without an answer by {{due}}, the team may return the ticket to the buyer.',
  },
  fr: {
    ticket: 'Le billet {{position}}',
    theTicket: 'Le billet',
    ready: {
      not_transferred:
        "{{ticket}} est toujours avec vous. Pour que l'autre personne le voie dans l'app, ouvrez le billet, touchez Transférer et indiquez son @. Pas de compte Use Guide ? Créez un lien, valable 30 minutes. Si vous entrez ensemble, vous pouvez aussi montrer les QR codes à l'entrée.",
      link_expired:
        "Bonjour ! Le lien pour {{ticketLower}} a expiré : il est valable 30 minutes. Ouvrez l'achat {{code}}, créez un nouveau lien et demandez à la personne de l'ouvrir tout de suite.",
      link_pending:
        "Bonjour ! Le lien pour {{ticketLower}} a été créé et est encore valable. L'autre personne doit l'ouvrir et accepter avec son propre compte.",
      with_other:
        "Bonjour ! {{ticket}} est avec {{username}} depuis le {{date}}. Demandez à la personne de se connecter avec ce compte et d'ouvrir « Billets ».",
      show_at_door:
        "Bonjour ! Le délai de transfert est passé, mais votre entrée est garantie : montrez vous-même les QR codes de l'achat {{code}} à l'entrée.",
      payment_confirming:
        "Bonjour ! Le paiement de l'achat {{code}} est encore en cours de confirmation. Dès la réponse de la banque, l'achat apparaît dans l'app et vous recevez une notification. Pas besoin de payer à nouveau.",
      payment_not_done:
        "Bonjour ! Le paiement de l'achat {{code}} n'a pas abouti et rien n'a été débité. Si un montant apparaît à la banque, il revient tout seul.",
      refund_on_the_way:
        "Bonjour ! Le remboursement de l'achat {{code}} a été demandé et est en route. Le Pix revient en général le jour même ; par carte, cela dépend de la banque et peut figurer sur le prochain relevé.",
      refund_sent:
        "Bonjour ! Le remboursement de l'achat {{code}} est parti le {{date}}, pour {{amount}}. Par carte, il figure sur le relevé selon la banque.",
      payout_reason:
        "Bonjour ! Nous avons vérifié le versement de l'achat {{code}}. La raison figure sur votre relevé, et le montant part dès que le point en attente est réglé.",
      fixing:
        "Bonjour ! Le problème vient de nous et l'équipe technique s'en occupe déjà. Nous vous prévenons ici. S'il ne peut pas être réglé avant le début, nous remboursons la totalité.",
    },
    returnRequest:
      "Bonjour ! La personne qui a acheté le billet {{position}} pour {{title}} dit qu'il a été envoyé à la mauvaise personne et demande à le récupérer. Si c'est une erreur, touchez « Rendre le billet ». Si le billet est à vous, dites-nous ici comment vous l'avez reçu. Sans réponse avant le {{due}}, l'équipe peut rendre le billet à la personne qui l'a acheté.",
  },
};

const BY_CAUSE: Partial<Record<CaseCauseCode, readonly ReadyReplyId[]>> = {
  ticket_with_you: ['not_transferred', 'link_expired'],
  ticket_link_expired: ['link_expired', 'not_transferred'],
  ticket_link_pending: ['link_pending', 'link_expired'],
  ticket_with_other: ['with_other'],
  ticket_transfer_closed: ['show_at_door'],
  ticket_transfer_not_allowed: ['show_at_door'],
  data_mismatch: ['fixing'],
  payment_confirming: ['payment_confirming'],
  payment_declined: ['payment_not_done'],
  payment_expired: ['payment_not_done'],
  payment_late_refund: ['refund_on_the_way'],
  refund_pending: ['refund_on_the_way'],
  refund_done: ['refund_sent'],
  payout_waiting: ['payout_reason'],
  payout_claim: ['payout_reason'],
  payout_dispute: ['payout_reason'],
  payout_proof: ['payout_reason'],
  payout_refund: ['payout_reason'],
  payout_account: ['payout_reason'],
};

function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => values[key] ?? '');
}

function dateText(iso: string, locale: Locale, timeZone: string | null): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: timeZone ?? 'America/Sao_Paulo',
  }).format(new Date(iso));
}

function valuesOf(supportCase: SupportCase): Record<string, string> {
  const { locale, subject, cause } = supportCase;
  const texts = TEXTS[locale];
  const facts = cause?.facts ?? {};
  const position = facts.position;
  const ticket =
    position === undefined ? texts.theTicket : fill(texts.ticket, { position: String(position) });
  return {
    code: subject.code,
    ticket,
    ticketLower: ticket.charAt(0).toLocaleLowerCase(locale) + ticket.slice(1),
    username: typeof facts.username === 'string' ? `@${facts.username}` : '',
    date: typeof facts.date === 'string' ? dateText(facts.date, locale, subject.timeZone) : '',
    amount:
      typeof facts.amountMinor === 'number'
        ? new Intl.NumberFormat(locale, { style: 'currency', currency: 'BRL' }).format(
            facts.amountMinor / 100
          )
        : '',
  };
}

/** As respostas que combinam com a causa encontrada; sem causa, a pessoa da equipe escreve. */
export function readyRepliesOf(supportCase: SupportCase): ReadyReply[] {
  const ids = supportCase.cause ? (BY_CAUSE[supportCase.cause.code] ?? []) : [];
  const values = valuesOf(supportCase);
  return ids.map((id) => ({ id, text: fill(TEXTS[supportCase.locale].ready[id], values) }));
}

/** Pedido de devolução no idioma de quem recebeu, com o prazo na hora do evento. */
export function returnRequestTextOf(
  subject: SupportCase['subject'],
  locale: Locale,
  input: { position: number; dueAt: string }
): string {
  return fill(TEXTS[locale].returnRequest, {
    position: String(input.position),
    title: subject.title,
    due: dateText(input.dueAt, locale, subject.timeZone),
  });
}
