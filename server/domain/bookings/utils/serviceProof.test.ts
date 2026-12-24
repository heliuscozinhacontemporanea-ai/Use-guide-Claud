import { describe, expect, it } from 'vitest';
import { hasServiceProof, newCheckIns, requiresServiceProof, serviceProofAt } from './serviceProof';

const CHECK_IN = { at: 't', byUid: 'p' };

describe('prova do serviço (D20)', () => {
  it('check-in de alguma unidade com código ou QR, ou "sim" do cliente, provam', () => {
    expect(hasServiceProof({ checkIns: [{ ...CHECK_IN, unit: 1, method: 'code' }] })).toBe(true);
    expect(hasServiceProof({ checkIns: [{ ...CHECK_IN, unit: 0, method: 'qr' }] })).toBe(true);
    expect(hasServiceProof({ checkIns: [{ ...CHECK_IN, unit: 0, method: 'no_code' }] })).toBe(
      false
    );
    expect(
      hasServiceProof({
        checkIns: [{ ...CHECK_IN, unit: 0, method: 'no_code' }],
        serviceConfirmation: {
          askedAt: 't',
          answerBy: 't',
          reason: 'no_code',
          resolution: 'confirmed',
        },
      })
    ).toBe(true);
    expect(
      hasServiceProof({
        serviceConfirmation: {
          askedAt: 't',
          answerBy: 't',
          reason: 'no_record',
          resolution: 'refunded',
        },
      })
    ).toBe(false);
    expect(hasServiceProof({})).toBe(false);
  });

  it('a hora da prova é a do primeiro check-in com código, ou a do "sim" do cliente', () => {
    const answer = {
      askedAt: '2026-11-29T10:00:00.000Z',
      answerBy: '2026-12-01T10:00:00.000Z',
      reason: 'no_record' as const,
      resolution: 'confirmed' as const,
    };
    const checkIns = [
      { at: '2026-11-28T09:00:00.000Z', byUid: 'p', unit: 2, method: 'no_code' as const },
      { at: '2026-11-28T13:00:00.000Z', byUid: 'p', unit: 1, method: 'code' as const },
      { at: '2026-11-28T12:00:00.000Z', byUid: 'p', unit: 0, method: 'qr' as const },
    ];
    expect(serviceProofAt({ checkIns, serviceConfirmation: answer })).toBe(
      '2026-11-28T12:00:00.000Z'
    );
    expect(
      serviceProofAt({
        serviceConfirmation: { ...answer, answeredAt: '2026-11-30T08:00:00.000Z' },
      })
    ).toBe('2026-11-30T08:00:00.000Z');
    expect(serviceProofAt({ serviceConfirmation: answer })).toBe(answer.askedAt);
    expect(serviceProofAt({ checkIns: checkIns.slice(0, 1) })).toBeNull();
  });

  it('unidade repetida ou fora da reserva não conta de novo', () => {
    const booking = {
      participantsCount: 2,
      checkIns: [{ ...CHECK_IN, unit: 0, method: 'code' as const }],
    };
    const added = newCheckIns(booking, [
      { ...CHECK_IN, unit: 0, method: 'code' },
      { ...CHECK_IN, unit: 1, method: 'code' },
      { ...CHECK_IN, unit: 1, method: 'qr' },
      { ...CHECK_IN, unit: 2, method: 'code' },
    ]);
    expect(added.map((item) => item.unit)).toEqual([1]);
  });

  it('passeio, aluguel e translado esperam a prova; entrada de atração não', () => {
    expect(requiresServiceProof('tour')).toBe(true);
    expect(requiresServiceProof('rental')).toBe(true);
    expect(requiresServiceProof('transfer')).toBe(true);
    expect(requiresServiceProof('private_entry')).toBe(false);
  });
});
