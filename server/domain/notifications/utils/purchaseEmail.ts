import type { Locale } from '../../../shared/kernel/locale';
import { SITE_URL } from '../../../shared/kernel/siteUrl';
import { PLATFORM_TIME_ZONE, timeZoneOffsetMs } from '../../../shared/kernel/timeZones';
import type { EmailTexts } from '../i18n/emailTexts';
import type { PurchaseEmailData, PurchaseEmailKind } from '../types/emailTypes';
import {
  type EmailBlock,
  type EmailContent,
  fillEmailText,
  formatCnpj,
  renderEmail,
} from './emailLayout';
import { emailTextsFor } from './emailTextsFor';
import { notificationPath } from './notificationPath';

interface Context {
  data: PurchaseEmailData;
  locale: Locale;
  texts: EmailTexts;
}

type EmailRow = Extract<EmailBlock, { type: 'rows' }>['rows'][number];

const linkTo = (screen: 'tickets' | 'bookings' | 'purchases' | 'terms') =>
  `${SITE_URL}${notificationPath({ screen })}`;

const money = (amountMinor: number, locale: Locale) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency: 'BRL' }).format(amountMinor / 100);

function dateAt(iso: string, { data, locale }: Context, options: Intl.DateTimeFormatOptions) {
  const timeZone = data.timeZone ?? PLATFORM_TIME_ZONE;
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    ...options,
    timeZone,
  }).format(new Date(iso));
}

/** Prazo ou momento: "31 de dez., 11:00", na hora do lugar. */
const momentAt = (iso: string, context: Context) =>
  dateAt(iso, context, { day: 'numeric', month: 'short' });

/**
 * Data do serviço. Num e-mail não dá para saber o fuso de quem lê: a cidade vai junto quando a hora do
 * lugar é outra que não a de Brasília e para quem lê em outro idioma, que costuma vir de fora.
 */
function serviceDate(context: Context): string {
  const { data, texts } = context;
  const date = dateAt(data.startsAt, context, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const at = new Date(data.startsAt).getTime();
  const otherTime =
    data.timeZone !== null &&
    timeZoneOffsetMs(data.timeZone, at) !== timeZoneOffsetMs(PLATFORM_TIME_ZONE, at);
  return (otherTime || context.locale !== 'pt-BR') && data.city
    ? fillEmailText(texts.placeTime, { date, city: data.city })
    : date;
}

function plural(one: string, other: string, count: number, locale: Locale): string {
  const template = new Intl.PluralRules(locale).select(count) === 'one' ? one : other;
  return fillEmailText(template, { count });
}

/** As duas taxas do comprador (D57), cada uma na sua linha. */
function feeRows({ data, locale, texts }: Context): EmailRow[] {
  const { rows } = texts;
  return [
    { label: rows.serviceFee, minor: data.serviceFeeMinor },
    { label: rows.transactionFee, minor: data.paymentFeeMinor },
  ]
    .filter(({ minor }) => minor > 0)
    .map(({ label, minor }) => ({ label, value: money(minor, locale) }));
}

function amountRows(context: Context): EmailRow[] {
  const { data, locale, texts } = context;
  const { rows } = texts;
  const amount = (minor: number) => (minor === 0 ? rows.free : money(minor, locale));
  if (data.type === 'booking') {
    return [
      ...data.lines.map((line) => ({
        label: fillEmailText(rows.line, { count: line.quantity, label: line.label ?? data.title }),
        value: amount(line.amountMinor),
      })),
      ...(data.discountMinor > 0
        ? [
            {
              label: fillEmailText(rows.discount, { promo: data.promoCode ?? '' }).trim(),
              value: money(-data.discountMinor, locale),
            },
          ]
        : []),
      ...feeRows(context),
    ];
  }
  const item = plural(rows.tickets_one, rows.tickets_other, data.quantity, locale);
  return [
    {
      label:
        data.discountMinor > 0 && data.promoCode
          ? fillEmailText(rows.withPromo, { item, promo: data.promoCode })
          : item,
      value: amount(data.subtotalMinor - data.discountMinor),
    },
    ...feeRows(context),
  ];
}

function totalRow({ data, locale, texts }: Context): EmailRow[] {
  if (data.totalMinor === 0) return [];
  const label =
    data.paymentMethod === 'pix'
      ? texts.rows.totalPix
      : data.paymentMethod === 'card'
        ? texts.rows.totalCard
        : texts.rows.total;
  return [{ label, value: money(data.totalMinor, locale) }];
}

/** Até quando cancelar devolve o dinheiro desta compra (AGENTS.md §8.7), como na tela de pagar. */
function cancellationText(context: Context): string {
  const { data, texts } = context;
  const { fullUntil, withFeesUntil, partial } = data.cancellation;
  const { confirmed } = texts;
  const until = (iso: string) => momentAt(iso, context);
  const partialText = (template: string) =>
    partial
      ? fillEmailText(template, { percent: partial.percent, time: until(partial.until) })
      : '';
  if (!fullUntil) return partial ? partialText(confirmed.partial) : confirmed.none;
  const feeEndsFirst =
    data.serviceFeeMinor + data.paymentFeeMinor > 0 && withFeesUntil !== fullUntil;
  return [
    fillEmailText(feeEndsFirst ? confirmed.withoutFee : confirmed.full, { time: until(fullUntil) }),
    feeEndsFirst &&
      (withFeesUntil
        ? fillEmailText(confirmed.feeUntil, { time: until(withFeesUntil) })
        : confirmed.feeKept),
    partialText(confirmed.thenPartial),
  ]
    .filter(Boolean)
    .join(' ');
}

function confirmedEmail(context: Context): EmailContent {
  const { data, texts } = context;
  const { confirmed, rows } = texts;
  const tickets = data.type === 'ticket_order';
  const cancellation: EmailBlock[] =
    data.totalMinor > 0
      ? [
          {
            type: 'paragraph',
            strong: confirmed.cancellation,
            text: cancellationText(context),
            link: { label: confirmed.rules, url: linkTo('terms') },
          },
        ]
      : [];
  const seller: EmailBlock[] = data.seller
    ? [
        {
          type: 'paragraph',
          strong: confirmed.soldBy,
          text: fillEmailText(confirmed.seller, {
            name: data.seller.name,
            cnpj: formatCnpj(data.seller.cnpj),
          }),
        },
      ]
    : [];
  return {
    subject: fillEmailText(confirmed.subject, { title: data.title }),
    heading: confirmed.heading,
    blocks: [
      { type: 'paragraph', text: fillEmailText(texts.code, { code: data.code }) },
      {
        type: 'rows',
        rows: [
          { label: rows.when, value: serviceDate(context) },
          ...(data.place ? [{ label: rows.where, value: data.place }] : []),
          ...amountRows(context),
          ...totalRow(context),
        ],
      },
      {
        type: 'action',
        label: tickets ? confirmed.actionTickets : confirmed.actionBooking,
        url: linkTo(tickets ? 'tickets' : 'bookings'),
      },
      ...cancellation,
      ...seller,
    ],
    footerNote: tickets ? confirmed.qrOnlyInApp : confirmed.codeOnlyInApp,
  };
}

function refundRows(context: Context): EmailRow[] {
  const { data, locale, texts } = context;
  const { canceled, rows } = texts;
  const refund = data.refund;
  if (!refund) return [];
  const canceledAt = { label: rows.canceledAt, value: momentAt(refund.at, context) };
  if (refund.amountMinor <= 0) return [canceledAt];
  const [to, time] =
    data.paymentMethod === 'pix'
      ? [canceled.toPix, canceled.timePix]
      : data.paymentMethod === 'card'
        ? [canceled.toCard, canceled.timeCard]
        : [canceled.toOther, canceled.timeOther];
  return [
    canceledAt,
    { label: rows.refund, value: money(refund.amountMinor, locale) },
    { label: rows.refundTo, value: to },
    { label: rows.refundTime, value: time },
  ];
}

function canceledEmail(context: Context): EmailContent {
  const { data, texts } = context;
  const { canceled } = texts;
  const refunds = (data.refund?.amountMinor ?? 0) > 0;
  const paid = data.totalMinor > 0;
  const blocks: EmailBlock[] = [
    { type: 'paragraph', text: fillEmailText(texts.code, { code: data.code }) },
  ];
  if (data.refund?.dateCanceled && refunds) {
    blocks.push({ type: 'paragraph', text: canceled.dateCanceled });
  }
  blocks.push({ type: 'rows', rows: refundRows(context) });
  if (!refunds && paid) blocks.push({ type: 'paragraph', text: canceled.noRefund });
  blocks.push({ type: 'action', label: canceled.action, url: linkTo('purchases') });
  return {
    subject: fillEmailText(refunds ? canceled.subject : canceled.subjectNoRefund, {
      title: data.title,
    }),
    heading: data.refund?.partial ? canceled.headingPartial : canceled.heading,
    blocks,
  };
}

function rescheduledEmail(context: Context): EmailContent {
  const { data, texts } = context;
  const { rescheduled, rows } = texts;
  const tickets = data.type === 'ticket_order';
  const until = data.rescheduleRefundUntil;
  return {
    subject: fillEmailText(rescheduled.subject, { title: data.title }),
    heading: rescheduled.heading,
    blocks: [
      { type: 'paragraph', text: fillEmailText(texts.code, { code: data.code }) },
      { type: 'paragraph', text: tickets ? rescheduled.tickets : rescheduled.booking },
      {
        type: 'rows',
        rows: [
          { label: rows.newDate, value: serviceDate(context) },
          ...(data.place ? [{ label: rows.where, value: data.place }] : []),
        ],
      },
      ...(until
        ? [
            {
              type: 'paragraph' as const,
              text: fillEmailText(rescheduled.refundUntil, { time: momentAt(until, context) }),
            },
          ]
        : []),
      { type: 'action', label: rescheduled.action, url: linkTo('purchases') },
    ],
  };
}

function refusedEmail({ data, locale, texts }: Context): EmailContent {
  const { refused } = texts;
  return {
    subject: fillEmailText(refused.subject, { title: data.title }),
    heading: refused.heading,
    blocks: [
      { type: 'paragraph', text: fillEmailText(texts.code, { code: data.code }) },
      {
        type: 'paragraph',
        text: fillEmailText(refused.text, {
          amount: money(data.refund?.amountMinor ?? 0, locale),
        }),
      },
      { type: 'action', label: refused.action, url: linkTo('purchases') },
      { type: 'paragraph', text: refused.keySafety },
    ],
  };
}

const CONTENT: Record<PurchaseEmailKind, (context: Context) => EmailContent> = {
  purchase_confirmed: confirmedEmail,
  purchase_canceled: canceledEmail,
  purchase_rescheduled: rescheduledEmail,
  refund_refused: refusedEmail,
};

export function renderPurchaseEmail(
  kind: PurchaseEmailKind,
  data: PurchaseEmailData,
  locale: Locale
): { subject: string; html: string; text: string } {
  const texts = emailTextsFor(locale);
  return renderEmail(CONTENT[kind]({ data, locale, texts }), locale, texts);
}
