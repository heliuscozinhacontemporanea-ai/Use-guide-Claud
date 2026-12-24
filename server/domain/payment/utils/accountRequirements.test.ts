import { describe, expect, it } from 'vitest';
import { dueRequirements, requirementsDueKind, sendByOf } from './accountRequirements';

const NOW = new Date('2026-12-24T15:00:00.000Z');

describe('pendências da conta de recebimento (D56)', () => {
  it('o vencido também vem entre os atuais: conta uma vez só', () => {
    expect(
      dueRequirements({
        requirementsCurrentlyDue: ['external_account', 'company.tax_id'],
        requirementsPastDue: ['external_account'],
      })
    ).toEqual(['external_account', 'company.tax_id']);
  });

  it.each([
    [[], null],
    [['person_1.verification.document'], 'person_document'],
    [['representative.proof_of_liveness'], 'person_document'],
    [['company.verification.document'], 'company_document'],
    [['external_account'], 'bank_account'],
    [['company.phone'], 'details'],
    [['external_account', 'company.verification.document'], 'details'],
  ])('%j é %s', (requirements, kind) => {
    expect(requirementsDueKind(requirements)).toBe(kind);
  });

  it('mostra o último dia que ainda cabe inteiro, e hoje quando falta menos de um dia', () => {
    expect(sendByOf('2027-01-16T09:00:00.000Z', NOW)).toBe('2027-01-15T09:00:00.000Z');
    expect(sendByOf('2026-12-25T09:00:00.000Z', NOW)).toBe(NOW.toISOString());
    expect(sendByOf('2026-12-24T14:00:00.000Z', NOW)).toBeNull();
    expect(sendByOf(null, NOW)).toBeNull();
  });
});
