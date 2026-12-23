import type { Translate } from '../../../shared/i18n/translate';
import { formatBusinessDateTime } from '../../../shared/utils/businessDateTime';
import { formatMoneyMinor } from '../../../shared/utils/money';
import type { SupportCause, SupportTicket } from '../types/supportCase';

export interface CauseText {
  title: string;
  text: string;
}

/** Fatos na hora do lugar do serviço; os de dinheiro ficam no horário de Brasília (AGENTS.md §1). */
const PLACE_TIME = /^ticket_/;

/**
 * Texto da causa encontrada, no idioma da pessoa. `null` para um código que esta versão do app ainda não
 * conhece: a tela segue para a mensagem, sem frase errada.
 */
export function causeText(
  t: Translate,
  language: string,
  cause: SupportCause,
  context: { ticket: SupportTicket | null; timeZone?: string }
): CauseText | null {
  const { facts } = cause;
  const code =
    cause.code === 'ticket_with_other' && !facts.username ? 'ticket_with_other_hidden' : cause.code;
  const key = `supportCases.causes.${code}`;
  const values = {
    position: facts.position,
    username: facts.username,
    name: context.ticket?.holderName.trim().split(/\s+/)[0] || t('supportCases.otherPerson'),
    amount:
      typeof facts.amountMinor === 'number' ? formatMoneyMinor(facts.amountMinor, language) : '',
    date:
      typeof facts.date === 'string'
        ? formatBusinessDateTime(
            facts.date,
            language,
            PLACE_TIME.test(code) ? context.timeZone : undefined
          )
        : '',
  };
  const title = t(`${key}.title`, { ...values, defaultValue: '' });
  return title ? { title, text: t(`${key}.text`, values) } : null;
}

/** Causa que a própria pessoa resolve transferindo o ingresso. */
export function solvedByTransfer(cause: SupportCause): boolean {
  return cause.code === 'ticket_with_you' || cause.code === 'ticket_link_expired';
}

/** Causa em que quem comprou mostra o QR Code na entrada. */
export function solvedAtDoor(cause: SupportCause): boolean {
  return cause.code === 'ticket_transfer_closed' || cause.code === 'ticket_transfer_not_allowed';
}
