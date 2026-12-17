import {
  PLATFORM_TIME_ZONE,
  zonedDateTimeToIso,
  zonedDayKey,
} from '../../../shared/kernel/timeZones';

/** A revisão de acessos abre em 1º de março, junho, setembro e dezembro (D45). */
export const STAFF_REVIEW_MONTHS = [3, 6, 9, 12] as const;
/** Dura 14 dias e termina às 23h59 (Brasília) do dia 14. */
export const STAFF_REVIEW_DAYS = 14;
/** Concessão com menos de 30 dias na abertura fica para a revisão seguinte. */
export const STAFF_REVIEW_MIN_AGE_DAYS = 30;
/** O acesso temporário termina no máximo 180 dias depois de hoje. */
export const STAFF_TEMPORARY_MAX_DAYS = 180;

const DAY_MS = 86_400_000;

export interface StaffReviewCycle {
  /** "AAAA-MM" do mês em que abre. */
  id: string;
  opensAt: string;
  /** Último instante da revisão: 23h59min59s999 do dia 14, Brasília. */
  closesAt: string;
}

/** O que a revisão olha numa concessão: desde quando vale, o fim e a última confirmação. */
export interface ReviewableGrant {
  since: string;
  endsAt: string | null;
  reviewedAt: string | null;
}

/** "AAAA-MM-DD" somado de `days` dias (calendário, sem fuso). */
export function addDaysToDayKey(day: string, days: number): string {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Último milissegundo do dia "AAAA-MM-DD" em Brasília (contas da plataforma, AGENTS.md §1). */
export function endOfPlatformDay(day: string): string {
  const next = zonedDateTimeToIso(`${addDaysToDayKey(day, 1)}T00:00`, PLATFORM_TIME_ZONE);
  return new Date(Date.parse(next) - 1).toISOString();
}

const cycles = new Map<string, StaffReviewCycle>();

function cycleOf(year: number, month: number): StaffReviewCycle {
  const id = `${year}-${String(month).padStart(2, '0')}`;
  const cached = cycles.get(id);
  if (cached) return cached;
  const cycle = {
    id,
    opensAt: zonedDateTimeToIso(`${id}-01T00:00`, PLATFORM_TIME_ZONE),
    closesAt: endOfPlatformDay(`${id}-${String(STAFF_REVIEW_DAYS).padStart(2, '0')}`),
  };
  cycles.set(id, cycle);
  return cycle;
}

/** Revisões em ordem, a partir da que ainda não terminou em `from`. */
function* cyclesFrom(from: number): Generator<StaffReviewCycle> {
  const year = Number(zonedDayKey(new Date(from).toISOString(), PLATFORM_TIME_ZONE).slice(0, 4));
  for (let y = year; ; y += 1) {
    for (const month of STAFF_REVIEW_MONTHS) {
      const cycle = cycleOf(y, month);
      if (Date.parse(cycle.closesAt) >= from) yield cycle;
    }
  }
}

/** A revisão aberta agora, ou `null` fora dos 14 dias. */
export function openReviewCycle(now: Date): StaffReviewCycle | null {
  const [cycle] = cyclesFrom(now.getTime());
  return cycle && Date.parse(cycle.opensAt) <= now.getTime() ? cycle : null;
}

/** A próxima revisão que ainda vai abrir. */
export function nextReviewCycle(now: Date): StaffReviewCycle {
  for (const cycle of cyclesFrom(now.getTime())) {
    if (Date.parse(cycle.opensAt) > now.getTime()) return cycle;
  }
  throw new Error('unreachable');
}

/**
 * Entra na revisão: tinha 30 dias ou mais na abertura e não termina antes do fim dela (a temporária que
 * acaba antes não precisa de revisão).
 */
export function isInReviewCycle(grant: ReviewableGrant, cycle: StaffReviewCycle): boolean {
  const oldEnough =
    Date.parse(grant.since) <= Date.parse(cycle.opensAt) - STAFF_REVIEW_MIN_AGE_DAYS * DAY_MS;
  return oldEnough && (grant.endsAt === null || grant.endsAt > cycle.closesAt);
}

/** Alguém manteve a concessão depois que esta revisão abriu. */
export function isReviewedIn(grant: ReviewableGrant, cycle: StaffReviewCycle): boolean {
  return grant.reviewedAt !== null && grant.reviewedAt >= cycle.opensAt;
}

/**
 * Fim da primeira revisão que terminou sem que a concessão fosse mantida; `null` se não perdeu nenhuma.
 * O acesso termina nesse instante mesmo que o job do fim da revisão não rode (§2.3).
 */
export function reviewLapseAt(grant: ReviewableGrant, now: Date): string | null {
  for (const cycle of cyclesFrom(Date.parse(grant.since))) {
    if (Date.parse(cycle.closesAt) >= now.getTime()) return null;
    if (isInReviewCycle(grant, cycle) && !isReviewedIn(grant, cycle)) return cycle.closesAt;
  }
  return null;
}

/**
 * Quando e por que a concessão deixou de valer: `temporaryEnded` quando passou do "Até" antes de perder
 * uma revisão, `notReviewed` quando perdeu a revisão; `null` se ainda vale.
 */
export function reviewableEndOf(
  grant: ReviewableGrant,
  now: Date
): { at: string; cause: 'notReviewed' | 'temporaryEnded' } | null {
  const lapseAt = reviewLapseAt(grant, now);
  const temporaryEnded = grant.endsAt !== null && Date.parse(grant.endsAt) < now.getTime();
  if (temporaryEnded && grant.endsAt && (!lapseAt || grant.endsAt < lapseAt)) {
    return { at: grant.endsAt, cause: 'temporaryEnded' };
  }
  return lapseAt ? { at: lapseAt, cause: 'notReviewed' } : null;
}

/** Vale agora: não passou do fim do acesso temporário nem perdeu uma revisão. */
export function isGrantCurrent(grant: ReviewableGrant, now: Date): boolean {
  if (grant.endsAt !== null && Date.parse(grant.endsAt) < now.getTime()) return false;
  return reviewLapseAt(grant, now) === null;
}

/**
 * Fim do acesso temporário a partir do último dia escolhido ("AAAA-MM-DD"): de amanhã até 180 dias,
 * contados no dia de Brasília. `null` quando o dia não existe ou está fora do intervalo.
 */
export function temporaryEndsAt(endsOn: string, now: Date): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(endsOn) || addDaysToDayKey(endsOn, 0) !== endsOn) return null;
  const today = zonedDayKey(now.toISOString(), PLATFORM_TIME_ZONE);
  const first = addDaysToDayKey(today, 1);
  const last = addDaysToDayKey(today, STAFF_TEMPORARY_MAX_DAYS);
  if (endsOn < first || endsOn > last) return null;
  return endOfPlatformDay(endsOn);
}
