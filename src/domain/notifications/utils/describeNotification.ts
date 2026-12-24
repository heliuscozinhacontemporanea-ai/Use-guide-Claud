import type { TFunction } from 'i18next';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { placeTimeSuffix } from '../../../shared/utils/placeTime';
import { PLATFORM_TIME_ZONE } from '../../../shared/utils/timeZones';
import type { NotificationDate, StoredNotification } from '../types/notification';
import type { NotificationCenterItem } from '../types/notificationCategories';
import { daySummaryCounts } from './daySummaryParts';

/** Dados que, se vierem vazios, trocam o texto pela versão sem eles (`titleGeneric`/`bodyGeneric`). */
const NAMED_PARAMS = ['event', 'business', 'username', 'listing', 'offer', 'meetingPoint'] as const;

export function toDate(value: NotificationDate): Date {
  if (!value) return new Date(0);
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') return new Date(value);
  if (typeof value.toDate === 'function') return value.toDate();
  return new Date((value.seconds ?? 0) * 1000);
}

function hasText(t: TFunction, key: string, values: Record<string, string | number> = {}): boolean {
  return t(key, { ...values, defaultValue: '' }) !== '';
}

/** "3 passeios (14 pessoas) e 1 aluguel", com o plural e o "e" do idioma (D41). */
function daySummary(t: TFunction, base: string, params: Record<string, unknown>, locale: string) {
  const parts = daySummaryCounts(params).map((part) => {
    const text = t(`${base}.${part.key}`, { count: part.count });
    if (!part.detail) return text;
    const detail = t(`${base}.${part.detail.key}`, { count: part.detail.count });
    return t(`${base}.withDetail`, { part: text, detail });
  });
  return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(parts);
}

/**
 * Monta título e texto no idioma ativo a partir do tipo e dos dados (D25, §12.5). Tipo desconhecido
 * (app antigo, tipo novo no servidor) vira um aviso genérico em vez de sumir.
 */
export function describeNotification(
  notification: StoredNotification,
  t: TFunction,
  locale: string
): NotificationCenterItem {
  const params = notification.params ?? {};
  const base = `notify.types.${notification.type}`;
  const known = hasText(t, `${base}.title`);
  const missingName = NAMED_PARAMS.some((name) => name in params && !params[name]);
  const values: Record<string, string | number> = { ...params };
  if (typeof params.username === 'string' && params.username) {
    values.username = `@${params.username}`;
  }
  // Hora do lugar do serviço (D28), com o lugar para quem está em outro fuso.
  const place = {
    timeZone: typeof params.timeZone === 'string' ? params.timeZone : undefined,
    city: typeof params.city === 'string' ? params.city : undefined,
  };
  const timeZone = place.timeZone ?? PLATFORM_TIME_ZONE;
  if (typeof params.startsAt === 'string') {
    const suffix = placeTimeSuffix(t, place, params.startsAt);
    const at = new Date(params.startsAt);
    values.date =
      new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short', timeZone }).format(
        at
      ) + suffix;
    values.time =
      new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone }).format(at) + suffix;
  }
  if (typeof params.dueAt === 'string') {
    values.due =
      new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short', timeZone }).format(
        new Date(params.dueAt)
      ) + placeTimeSuffix(t, place, params.dueAt);
  }
  if (typeof params.sendBy === 'string') {
    values.day = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      timeZone: PLATFORM_TIME_ZONE,
    }).format(new Date(params.sendBy));
  }
  if (typeof params.gateOpensAt === 'string' && params.gateOpensAt) {
    values.gateTime = new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone }).format(
      new Date(params.gateOpensAt)
    );
  }
  if (typeof params.amountMinor === 'number') {
    values.amount = formatMoneyMinor(params.amountMinor, locale);
  }
  if (notification.type === 'partner_day_summary') {
    values.summary = daySummary(t, base, params, locale);
  }
  for (const countKey of ['count', 'participants', 'rating', 'days']) {
    if (typeof params[countKey] === 'number') values.count = params[countKey];
  }
  const pick = (part: 'title' | 'body') =>
    missingName && hasText(t, `${base}.${part}Generic`, values)
      ? `${base}.${part}Generic`
      : `${base}.${part}`;

  return {
    id: notification.id,
    title: known ? t(pick('title'), values) : t('notify.center.title'),
    body: known ? t(pick('body'), values) : '',
    createdAt: toDate(notification.createdAt),
    read: notification.read,
    link: notification.link ?? null,
  };
}
