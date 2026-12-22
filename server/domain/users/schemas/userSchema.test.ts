import { describe, it, expect } from 'vitest';
import { updateUserProfileSchema } from './userSchema';

describe('User Validation Schemas (Backend)', () => {
  describe('updateUserProfileSchema', () => {
    it('should validate profile updates', () => {
      const result = updateUserProfileSchema.safeParse({
        firstName: 'Maria',
        lastName: 'Silva Nova',
        phone: '+5585999990000',
      });
      expect(result.success).toBe(true);
    });

    it('telefone só em E.164, vazio ou ausente (B109)', () => {
      const base = { firstName: 'Ana', lastName: 'Lima' };
      const parse = (phone?: unknown) =>
        updateUserProfileSchema.safeParse(phone === undefined ? base : { ...base, phone });
      for (const phone of ['+5585999990000', '+351912345678', '', undefined]) {
        expect(parse(phone).success).toBe(true);
      }
      expect(parse(undefined).data?.phone).toBe('');
      for (const phone of [
        '+55 (85) 99999-0000',
        '(85) 99999-0000',
        '85999990000',
        '+0585999990000',
        '+5585999990000123456',
        5585999990000,
      ]) {
        expect(parse(phone).success).toBe(false);
      }
    });

    it('aceita só `acceptedUseTerms: true`; versão e data não vêm do app (D35 1b)', () => {
      const base = { firstName: 'Ana', lastName: 'Lima', phone: '' };
      expect(updateUserProfileSchema.safeParse({ ...base, acceptedUseTerms: true }).success).toBe(
        true
      );
      expect(updateUserProfileSchema.safeParse({ ...base, acceptedUseTerms: false }).success).toBe(
        false
      );
      expect(
        updateUserProfileSchema.safeParse({ ...base, useTerms: { version: 'x', acceptedAt: 'y' } })
          .success
      ).toBe(false);
    });
  });
});
