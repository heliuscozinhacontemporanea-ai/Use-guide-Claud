import {
  PLATFORM_TIME_ZONE,
  zonedDateTimeToIso,
  zonedDayKey,
} from '../../../shared/utils/timeZones';

// Repete as contas de `server/domain/staff/utils/staffReview.ts` (D45) para mostrar a situação de cada
// pessoa sem outra leitura; quem decide é o servidor. `staffReviewCycle.parity.test.ts` compara os dois.

/** A revisão de acessos abre em 1º de março, junho, setembro e dezembro. */
export const STAFF_REVIEW_MONTHS = [3, 6, 9, 12] as const;
/** Dura 14 dias e termina às 23h59 (Brasília) do dia 14. */
export const STAFF_REVIEW_DAYS = 14;
/** Concessão com menos de 30 dias na abertura fica para a revisão seguinte. */
export const STAFF_REVIEW_MIN_AGE_DAYS = 30;
/** O acesso temporário termina no máximo 180 dias depois de hoje. */
export const STAFF_TEMPORARY_MAX_DAYS = 180;
/** Nos 3 últimos dias, o prazo da revisão fica destacado (IN0). */
export const STAFF_REVIEW_URGENT_DAYS = 3;

const DAY_MS = 86_400_000;

export interface StaffReviewCycle {
  /** "AAAA-MM" do mês em que abre. */
  id: string;
  opensAt: string;
  closesAt: string;
}

/** O que a revisão olha numa concessão. */
export interface StaffReviewableGrant {
  since: string;
  endsAt: string | null;
  reviewedAt: string | null;
}

/** "AAAA-MM-DD" somado de `days` dias (calendário, sem fuso). */
export function addDaysToDayKey(day: string, days: number): string {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function endOfPlatformDay(day: string): string {
  const next = zonedDateTimeToIso(`${addDaysToDayKey(day, 1)}T00:00`, PLATFORM_TIME_ZONE);
  return new Date(Date.parse(next) - 1).toISOString();
}

function cycleOf(year: number, month: number): StaffReviewCycle {
  const id = `${year}-${String(month).padStart(2, '0')}`;
  return {
    id,
    opensAt: zonedDateTimeToIso(`${id}-01T00:00`, PLATFORM_TIME_ZONE),
    closesAt: endOfPlatformDay(`${id}-${String(STAFF_REVIEW_DAYS).padStart(2, '0')}`),
  };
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

/** Entra na revisão: 30 dias ou mais na abertura, e não termina antes do fim dela. */
export function isInReviewCycle(grant: StaffReviewableGrant, cycle: StaffReviewCycle): boolean {
  const oldEnough =
    Date.parse(grant.since) <= Date.parse(cycle.opensAt) - STAFF_REVIEW_MIN_AGE_DAYS * DAY_MS;
  return oldEnough && (grant.endsAt === null || grant.endsAt > cycle.closesAt);
}

/** Alguém manteve a concessão depois que esta revisão abriu. */
export function isReviewedIn(grant: StaffReviewableGrant, cycle: StaffReviewCycle): boolean {
  return grant.reviewedAt !== null && grant.reviewedAt >= cycle.opensAt;
}

/**
 * A revisão que vai olhar a concessão: a aberta, se ela entra, ou a próxima em que entra; `null` quando
 * o acesso temporário termina antes (não passa por revisão).
 */
export function reviewCycleFor(grant: StaffReviewableGrant, now: Date): StaffReviewCycle | null {
  // Em duas revisões, toda concessão sem data de fim já tem 30 dias; a temporária dura até 180 dias.
  let seen = 0;
  for (const cycle of cyclesFrom(now.getTime())) {
    if (isInReviewCycle(grant, cycle)) return cycle;
    if (grant.endsAt !== null && grant.endsAt <= cycle.closesAt) return null;
    seen += 1;
    if (seen > 3) return null;
  }
  return null;
}

/** Dias que o "Até" do acesso temporário aceita: de amanhã até 180 dias, no dia de Brasília. */
export function temporaryEndRange(now: Date): { min: string; max: string } {
  const today = zonedDayKey(now.toISOString(), PLATFORM_TIME_ZONE);
  return {
    min: addDaysToDayKey(today, 1),
    max: addDaysToDayKey(today, STAFF_TEMPORARY_MAX_DAYS),
  };
}

/** O "Até" é um dia que existe, dentro de `temporaryEndRange`. */
export function isTemporaryEndValid(endsOn: string, now: Date): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(endsOn) || addDaysToDayKey(endsOn, 0) !== endsOn) return false;
  const { min, max } = temporaryEndRange(now);
  return endsOn >= min && endsOn <= max;
}
