import { describe, expect, it } from 'vitest';
import {
  calculateBuyerRefund,
  canChangeCancellationPolicy,
  cancellationTermsOf,
  isCancellationPolicyAllowed,
} from './cancellationPolicy';

const STARTS = '2026-12-31T22:00:00.000Z';
const hoursBefore = (h: number) => new Date(new Date(STARTS).getTime() - h * 3600_000);
// Compra antiga: fora do arrependimento, para testar só a política.
const OLD_PURCHASE = '2026-10-01T12:00:00.000Z';

function refund(
  family: 'event' | 'booking' | 'transfer',
  policy: Parameters<typeof calculateBuyerRefund>[0]['policy'],
  hours: number,
  purchasedAt = OLD_PURCHASE
) {
  return calculateBuyerRefund({
    family,
    policy,
    purchasedAt,
    startsAt: STARTS,
    now: hoursBefore(hours),
    paidMinor: 10000,
    feesMinor: 300,
  });
}

describe('políticas de cancelamento (D14)', () => {
  it('arrependimento: 7 dias da compra e 48 h antes do início devolve tudo, com as taxas', () => {
    const purchased = hoursBefore(100).toISOString();
    // Vale até 48 h antes do início, que chega antes dos 7 dias da compra.
    expect(refund('event', 'none', 72, purchased)).toEqual({
      reason: 'withdrawal',
      percent: 100,
      refundMinor: 10000,
      feesRefundMinor: 300,
      until: hoursBefore(48).toISOString(),
    });
    // Menos de 48 h antes do início: vale a política, e as taxas não voltam.
    expect(refund('event', 'none', 40, purchased)).toMatchObject({
      reason: 'none',
      refundMinor: 0,
    });
    expect(refund('event', 'flexible', 40, purchased)).toMatchObject({
      reason: 'policy',
      refundMinor: 10000,
      feesRefundMinor: 0,
    });
  });

  it('reagendamento: até 7 dias depois do aviso e antes da nova data devolve tudo (D16 4A)', () => {
    const base = {
      family: 'event' as const,
      policy: 'none' as const,
      purchasedAt: OLD_PURCHASE,
      startsAt: STARTS,
      paidMinor: 10000,
      feesMinor: 300,
    };
    const now = hoursBefore(24);
    const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
    // Aviso de 7 dias atrás: o prazo termina agora.
    expect(calculateBuyerRefund({ ...base, now, rescheduledAt: daysAgo(7) })).toEqual({
      reason: 'reschedule',
      percent: 100,
      refundMinor: 10000,
      feesRefundMinor: 300,
      until: now.toISOString(),
    });
    expect(calculateBuyerRefund({ ...base, now, rescheduledAt: daysAgo(7.1) })).toMatchObject({
      reason: 'none',
    });
    expect(
      calculateBuyerRefund({ ...base, now: hoursBefore(-1), rescheduledAt: daysAgo(1) })
    ).toMatchObject({ reason: 'none', refundMinor: 0 });
  });

  it('informa até quando vale o reembolso de agora', () => {
    const purchased = hoursBefore(30 * 24).toISOString();
    // Arrependimento termina 7 dias depois da compra, antes das 48 h do início.
    expect(refund('booking', 'none', 29 * 24, purchased).until).toBe(
      hoursBefore(23 * 24).toISOString()
    );
    // Moderada das reservas: 100% até 5 dias antes, depois 50% até 24 h antes.
    expect(refund('booking', 'moderate', 6 * 24).until).toBe(hoursBefore(5 * 24).toISOString());
    expect(refund('booking', 'moderate', 3 * 24).until).toBe(hoursBefore(24).toISOString());
    expect(refund('booking', 'moderate', 12).until).toBeNull();
  });

  it('eventos: flexível 24 h, moderada 7 dias, rígida 30 dias', () => {
    expect(refund('event', 'flexible', 25).refundMinor).toBe(10000);
    expect(refund('event', 'flexible', 23).refundMinor).toBe(0);
    expect(refund('event', 'moderate', 7 * 24).refundMinor).toBe(10000);
    expect(refund('event', 'moderate', 6 * 24).refundMinor).toBe(0);
    expect(refund('event', 'strict', 30 * 24).refundMinor).toBe(10000);
    expect(refund('event', 'strict', 29 * 24).refundMinor).toBe(0);
  });

  it('reservas: moderada devolve 100% até 5 dias e 50% até 24 h; rígida 50% até 7 dias', () => {
    expect(refund('booking', 'moderate', 5 * 24).refundMinor).toBe(10000);
    expect(refund('booking', 'moderate', 48).refundMinor).toBe(5000);
    expect(refund('booking', 'moderate', 12).refundMinor).toBe(0);
    expect(refund('booking', 'strict', 7 * 24).refundMinor).toBe(5000);
    expect(refund('booking', 'strict', 6 * 24).refundMinor).toBe(0);
  });

  it('no translado, o centavo que sobra fica com o comprador', () => {
    const result = calculateBuyerRefund({
      family: 'transfer',
      policy: 'transfer_standard',
      purchasedAt: OLD_PURCHASE,
      startsAt: STARTS,
      now: hoursBefore(30),
      paidMinor: 12_001,
      feesMinor: 1_967,
    });
    expect(result.refundMinor + result.feesRefundMinor).toBeGreaterThanOrEqual(13_968 * 0.95);
  });

  it('translado retém no máximo 5% de tudo que foi pago, com aviso de 24 h (CC art. 740)', () => {
    expect(refund('transfer', 'transfer_standard', 30)).toMatchObject({
      refundMinor: 9500,
      feesRefundMinor: 285,
    });
    expect(refund('transfer', 'transfer_flexible', 30).feesRefundMinor).toBe(300);
    expect(refund('transfer', 'transfer_standard', 10).feesRefundMinor).toBe(0);
    expect(refund('transfer', 'transfer_flexible', 30).refundMinor).toBe(10000);
    expect(refund('transfer', 'transfer_standard', 10).refundMinor).toBe(0);
  });

  it('depois do início (no-show) não há reembolso', () => {
    expect(refund('booking', 'flexible', 0).refundMinor).toBe(0);
    expect(refund('booking', 'flexible', -2).reason).toBe('none');
  });

  it('cada família aceita só as próprias opções', () => {
    expect(isCancellationPolicyAllowed('transfer', 'flexible')).toBe(false);
    expect(isCancellationPolicyAllowed('booking', 'transfer_standard')).toBe(false);
    expect(isCancellationPolicyAllowed('event', 'strict')).toBe(true);
  });

  it('depois de publicar, só muda para igual ou mais flexível', () => {
    expect(canChangeCancellationPolicy('event', 'strict', 'flexible')).toBe(true);
    expect(canChangeCancellationPolicy('event', 'moderate', 'moderate')).toBe(true);
    expect(canChangeCancellationPolicy('event', 'flexible', 'none')).toBe(false);
    expect(canChangeCancellationPolicy('transfer', 'transfer_standard', 'transfer_flexible')).toBe(
      true
    );
    expect(canChangeCancellationPolicy('booking', 'none', 'transfer_flexible')).toBe(false);
  });
});

describe('prazos de cancelamento mostrados antes de pagar (D56)', () => {
  const terms = (
    family: 'event' | 'booking' | 'transfer',
    policy: string,
    purchasedAt = OLD_PURCHASE
  ) => cancellationTermsOf({ family, policy, purchasedAt, startsAt: STARTS });

  it('mostra a data mais tardia entre a política e os 7 dias da compra', () => {
    const recent = hoursBefore(100).toISOString();
    // Arrependimento até 48 h antes; a política flexível vai até 24 h antes.
    expect(terms('event', 'flexible', recent)).toEqual({
      fullUntil: hoursBefore(24).toISOString(),
      withFeesUntil: hoursBefore(48).toISOString(),
      partial: null,
    });
    // Sem reembolso pela política: vale só o arrependimento.
    expect(terms('event', 'none', recent)).toEqual({
      fullUntil: hoursBefore(48).toISOString(),
      withFeesUntil: hoursBefore(48).toISOString(),
      partial: null,
    });
  });

  it('diz o que ainda volta depois da data do valor inteiro', () => {
    const recent = hoursBefore(400).toISOString();
    const moderate = terms('booking', 'moderate', recent);
    expect(moderate.partial?.percent).toBeLessThan(100);
    expect(Date.parse(moderate.partial?.until ?? '')).toBeGreaterThan(
      Date.parse(moderate.fullUntil ?? '')
    );
  });

  it('em cima da hora, só o que ainda está no prazo aparece', () => {
    const late = hoursBefore(10).toISOString();
    expect(terms('event', 'none', late)).toEqual({
      fullUntil: null,
      withFeesUntil: null,
      partial: null,
    });
    expect(terms('event', 'flexible', late)).toEqual({
      fullUntil: null,
      withFeesUntil: null,
      partial: null,
    });
  });

  it('as datas mostradas são as mesmas que o reembolso aplica', () => {
    const recent = hoursBefore(100).toISOString();
    for (const [family, policy] of [
      ['event', 'flexible'],
      ['event', 'none'],
      ['booking', 'moderate'],
      ['booking', 'strict'],
      ['transfer', 'transfer_standard'],
    ] as const) {
      const shown = terms(family, policy, recent);
      const at = (iso: string, deltaMs: number) =>
        calculateBuyerRefund({
          family,
          policy,
          purchasedAt: recent,
          startsAt: STARTS,
          now: new Date(Date.parse(iso) + deltaMs),
          paidMinor: 10000,
          feesMinor: 300,
        });
      if (shown.fullUntil) {
        expect(at(shown.fullUntil, -60_000).percent).toBe(100);
        expect(at(shown.fullUntil, 60_000).percent).toBeLessThan(100);
      }
      if (shown.withFeesUntil) {
        expect(at(shown.withFeesUntil, -60_000).feesRefundMinor).toBeGreaterThan(0);
        expect(at(shown.withFeesUntil, 60_000).feesRefundMinor).toBe(0);
      }
      if (shown.partial) {
        expect(at(shown.partial.until, -60_000).percent).toBe(shown.partial.percent);
      }
    }
  });
});
