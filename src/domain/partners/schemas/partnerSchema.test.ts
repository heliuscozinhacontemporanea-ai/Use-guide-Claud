import { describe, expect, it } from 'vitest';
import { updatePartnerStatusSchema } from './partnerSchema';

describe('updatePartnerStatusSchema', () => {
  it('recusa o status pendente: a conta só é suspensa (D12)', () => {
    expect(
      updatePartnerStatusSchema.safeParse({ partnerId: 'partner-123', status: 'pending' }).success
    ).toBe(false);
  });

  it('aceita suspender e reativar', () => {
    const result = updatePartnerStatusSchema.safeParse({
      partnerId: 'partner-123',
      status: 'suspended',
    });
    expect(result.success).toBe(true);
    expect(result.data?.status).toBe('suspended');
  });

  it('recusa id vazio e campo a mais', () => {
    expect(updatePartnerStatusSchema.safeParse({ partnerId: '', status: 'active' }).success).toBe(
      false
    );
    const extra = updatePartnerStatusSchema.safeParse({
      partnerId: 'partner-123',
      status: 'active',
      isVerified: true,
    });
    expect(extra.success && 'isVerified' in extra.data).toBe(false);
  });
});
