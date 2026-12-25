import type { DisputeDefense, PaymentDispute } from '../../../../../domain/payment';
import {
  refundTiersOf,
  WITHDRAWAL_DAYS,
  WITHDRAWAL_MIN_HOURS_BEFORE_START,
} from '../../../../../shared/kernel/cancellationPolicy';
import type { Locale } from '../../../../../shared/kernel/locale';
import { PLATFORM_TIME_ZONE } from '../../../../../shared/kernel/timeZones';
import type { SupportPurchase } from '../../supportPurchase';
import { type PurchaseTerms, purchaseTermsOf } from './purchaseTerms';

interface DefenseFacts {
  service: string;
  when: string;
  used: string | null;
  paid: string;
  accepted: string | null;
  emailed: string | null;
  tiers: { percent: number; hours: number }[];
}

/** O banco pode ser de qualquer país: cada campo vai em português e em inglês. */
const TEXTS: Record<'pt-BR' | 'en', (facts: DefenseFacts) => Omit<DisputeDefense, 'serviceDate'>> =
  {
    'pt-BR': ({ service, when, used, paid, accepted, emailed, tiers }) => ({
      service: `${service}, em ${when}. Venda feita pelo Use Guide.`,
      ...(used ? { usage: `Uso registrado no local em ${used}, com o código da compra.` } : {}),
      cancellationPolicy: [
        `Cancelamento em até ${WITHDRAWAL_DAYS} dias da compra e até ${WITHDRAWAL_MIN_HOURS_BEFORE_START} h antes do início: devolução de 100%.`,
        ...(tiers.length > 0
          ? tiers.map(({ percent, hours }) => `Até ${hours} h antes do início: ${percent}%.`)
          : ['Depois disso, não há devolução.']),
        ...(accepted ? [`Aceito na compra, em ${accepted}.`] : []),
      ].join(' '),
      summary: [
        used
          ? `A compra foi paga em ${paid} e usada em ${used}.`
          : `A compra foi paga em ${paid}. O serviço estava disponível em ${when}.`,
        ...(emailed ? [`Os dados da compra foram enviados por e-mail em ${emailed}.`] : []),
      ].join(' '),
    }),
    en: ({ service, when, used, paid, accepted, emailed, tiers }) => ({
      service: `${service}, on ${when}. Sold by Use Guide.`,
      ...(used ? { usage: `Use recorded on site on ${used}, with the purchase code.` } : {}),
      cancellationPolicy: [
        `Cancellation within ${WITHDRAWAL_DAYS} days of purchase and up to ${WITHDRAWAL_MIN_HOURS_BEFORE_START} h before the start: 100% refund.`,
        ...(tiers.length > 0
          ? tiers.map(({ percent, hours }) => `Up to ${hours} h before the start: ${percent}%.`)
          : ['After that, there is no refund.']),
        ...(accepted ? [`Accepted at purchase, on ${accepted}.`] : []),
      ].join(' '),
      summary: [
        used
          ? `The purchase was paid on ${paid} and used on ${used}.`
          : `The purchase was paid on ${paid}. The service was available on ${when}.`,
        ...(emailed ? [`The purchase details were emailed on ${emailed}.`] : []),
      ].join(' '),
    }),
  };

/** Defesa com o que o app já sabe: datas, uso e política, sem nome nem contato de ninguém (§7.9). */
export function buildDisputeDefense(
  dispute: PaymentDispute,
  purchase: SupportPurchase,
  { emailSentAt, addition }: { emailSentAt: string | null; addition: string }
): DisputeDefense {
  const terms = purchaseTermsOf(purchase);
  const pt = TEXTS['pt-BR'](factsIn('pt-BR', dispute, purchase, terms, emailSentAt));
  const en = TEXTS.en(factsIn('en', dispute, purchase, terms, emailSentAt));
  const both = (a: string, b: string) => `${a}\n${b}`;
  return {
    service: both(pt.service, en.service),
    serviceDate: whenOf('en', purchase.subject.startsAt ?? dispute.openedAt, purchase),
    ...(pt.usage && en.usage ? { usage: both(pt.usage, en.usage) } : {}),
    cancellationPolicy: both(pt.cancellationPolicy, en.cancellationPolicy),
    summary: both(pt.summary, en.summary) + (addition ? `\n${addition}` : ''),
  };
}

function factsIn(
  locale: Locale,
  dispute: PaymentDispute,
  purchase: SupportPurchase,
  terms: PurchaseTerms,
  emailSentAt: string | null
): DefenseFacts {
  const { subject } = purchase;
  const at = (iso: string) => whenOf(locale, iso, purchase);
  return {
    service: subject.title,
    when: at(subject.startsAt ?? dispute.openedAt),
    used: dispute.usedAt && at(dispute.usedAt),
    paid: at(terms.paidAt),
    accepted: terms.acceptance && at(terms.acceptance.acceptedAt),
    emailed: emailSentAt && at(emailSentAt),
    tiers: refundTiersOf(terms.family, terms.policy).map(({ percent, hoursBefore }) => ({
      percent,
      hours: hoursBefore,
    })),
  };
}

function whenOf(locale: Locale, iso: string, { subject }: SupportPurchase): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: subject.timeZone ?? PLATFORM_TIME_ZONE,
  }).format(new Date(iso));
}
