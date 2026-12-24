import { PLATFORM_TIME_ZONE, timeZoneOffsetMs } from '../../../shared/kernel/timeZones';
import { DEFAULT_LOCALE, type Locale, SUPPORTED_LOCALES } from '../../../shared/kernel/locale';
import {
  NOTIFICATION_TEXTS_EN,
  NOTIFICATION_TEXTS_FR,
  NOTIFICATION_TEXTS_PT_BR,
  type NotificationTypeTexts,
} from '../i18n/notificationTexts';
import type { NotificationParams } from '../types/notificationTypes';
import { daySummaryCounts } from './daySummaryParts';
import { emailTextsFor } from './emailTextsFor';

const TEXTS: Record<Locale, NotificationTypeTexts> = {
  'pt-BR': NOTIFICATION_TEXTS_PT_BR,
  en: NOTIFICATION_TEXTS_EN,
  fr: NOTIFICATION_TEXTS_FR,
};
/** Dados que, se vierem vazios, trocam o texto pela versão sem eles (`titleGeneric`/`bodyGeneric`). */
const NAMED_PARAMS = ['event', 'business', 'username', 'listing', 'offer', 'meetingPoint'];
const COUNT_PARAMS = ['count', 'participants', 'rating', 'days'];
/** Instantes que entram no texto só com a hora: `startsAt` → `{{time}}`, `gateOpensAt` → `{{gateTime}}`. */
const TIME_PARAMS: Record<string, string> = { startsAt: 'time', gateOpensAt: 'gateTime' };

export function toLocale(value: unknown): Locale {
  return SUPPORTED_LOCALES.includes(value as Locale) ? (value as Locale) : DEFAULT_LOCALE;
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(values[key] ?? ''));
}

function plural(texts: Record<string, string>, key: string, count: number, locale: Locale): string {
  const form = new Intl.PluralRules(locale).select(count);
  return fill(texts[`${key}_${form}`] ?? texts[`${key}_other`] ?? '', { count });
}

/** "3 passeios (14 pessoas) e 1 aluguel", com o plural e o "e" do idioma (D41). */
function daySummary(texts: Record<string, string>, params: NotificationParams, locale: Locale) {
  const parts = daySummaryCounts(params).map((part) => {
    const text = plural(texts, part.key, part.count, locale);
    if (!part.detail) return text;
    const detail = plural(texts, part.detail.key, part.detail.count, locale);
    return fill(texts.withDetail ?? '', { part: text, detail });
  });
  return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(parts);
}

/**
 * "11:02": até quando a compra espera, na hora do lugar. O servidor não sabe o fuso do aparelho: a cidade vai
 * junto quando a hora do lugar não é a de Brasília e para quem lê em outro idioma, que costuma vir de fora.
 */
function holdTime(iso: string, params: NotificationParams, timeZone: string, locale: Locale) {
  const at = new Date(iso);
  const date = new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone }).format(at);
  const otherTime =
    timeZoneOffsetMs(timeZone, at.getTime()) !== timeZoneOffsetMs(PLATFORM_TIME_ZONE, at.getTime());
  return (otherTime || locale !== 'pt-BR') && params.city
    ? fill(emailTextsFor(locale).placeTime, { date, city: params.city })
    : date;
}

/**
 * Título e texto do push no idioma do aparelho, com as mesmas regras da central no app
 * (versão sem nome, @ no usuário, data no fuso do negócio e plural do idioma).
 */
export function renderNotificationText(
  type: string,
  params: NotificationParams,
  localeInput: unknown
): { title: string; body: string } | null {
  const locale = toLocale(localeInput);
  const texts = TEXTS[locale][type];
  if (!texts) return null;
  const values: Record<string, string | number> = { ...params };
  if (typeof params.username === 'string' && params.username) {
    values.username = `@${params.username}`;
  }
  // A data do serviço sai na hora do lugar (D28); avisos sem o fuso usam o da plataforma.
  const timeZone = typeof params.timeZone === 'string' ? params.timeZone : PLATFORM_TIME_ZONE;
  if (typeof params.startsAt === 'string') {
    values.date = new Intl.DateTimeFormat(locale, {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone,
    }).format(new Date(params.startsAt));
  }
  if (typeof params.dueAt === 'string') {
    values.due = new Intl.DateTimeFormat(locale, {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone,
    }).format(new Date(params.dueAt));
  }
  // Prazo da conta de recebimento: é da plataforma, e só o dia importa (D56).
  if (typeof params.sendBy === 'string') {
    values.day = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      timeZone: PLATFORM_TIME_ZONE,
    }).format(new Date(params.sendBy));
  }
  if (typeof params.amountMinor === 'number') {
    values.amount = new Intl.NumberFormat(locale, { style: 'currency', currency: 'BRL' }).format(
      params.amountMinor / 100
    );
  }
  for (const [param, name] of Object.entries(TIME_PARAMS)) {
    const iso = params[param];
    if (typeof iso === 'string' && iso) {
      values[name] = new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone }).format(
        new Date(iso)
      );
    }
  }
  if (typeof params.payBy === 'string') {
    values.until = holdTime(params.payBy, params, timeZone, locale);
  }
  if (type === 'partner_day_summary') values.summary = daySummary(texts, params, locale);
  for (const key of COUNT_PARAMS) {
    if (typeof params[key] === 'number') values.count = params[key];
  }
  const missingName = NAMED_PARAMS.some((name) => name in params && !params[name]);
  const form = new Intl.PluralRules(locale).select(Number(values.count ?? 0));
  const variant = (key: string): string | undefined =>
    texts[key] ?? texts[`${key}_${form}`] ?? texts[`${key}_other`];
  const pick = (part: 'title' | 'body'): string =>
    (missingName ? variant(`${part}Generic`) : undefined) ?? variant(part) ?? '';
  return { title: fill(pick('title'), values), body: fill(pick('body'), values) };
}
