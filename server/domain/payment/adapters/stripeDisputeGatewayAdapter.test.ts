import type Stripe from 'stripe';
import { describe, expect, it } from 'vitest';
import { toProviderDispute } from './stripeDisputeGatewayAdapter';

const DISPUTE = {
  id: 'dp_1',
  amount: 12_000,
  reason: 'fraudulent',
  status: 'needs_response',
  created: 1_796_212_800,
  charge: { payment_method_details: { type: 'card' } },
  evidence_details: { due_by: 1_797_120_000, submission_count: 0 },
};
const read = (overrides: object) =>
  toProviderDispute({ ...DISPUTE, ...overrides } as unknown as Stripe.Dispute);

describe('contestação lida do Stripe (D56)', () => {
  it('cartão à espera da defesa, com o prazo do banco', () => {
    expect(read({})).toEqual({
      id: 'dp_1',
      method: 'card',
      amountMinor: 12_000,
      reason: 'fraudulent',
      inquiry: false,
      openedAt: '2026-12-02T12:00:00.000Z',
      responseDueAt: '2026-12-13T00:00:00.000Z',
      needsResponse: true,
      defenseSent: false,
      result: null,
    });
  });

  it('Pix: sem prazo e sem defesa, mesmo quando só um dos dois objetos diz o meio', () => {
    const pix = { evidence_details: { due_by: 0, submission_count: 0 }, status: 'lost' };
    expect(read({ ...pix, charge: { payment_method_details: { type: 'pix' } } })).toMatchObject({
      method: 'pix',
      responseDueAt: null,
      needsResponse: false,
      result: 'lost',
    });
    expect(read({ ...pix, charge: 'ch_1', payment_method_details: { type: 'pix' } }).method).toBe(
      'pix'
    );
  });

  it.each([
    ['warning_needs_response', { inquiry: true, needsResponse: true, result: null }],
    ['warning_under_review', { inquiry: true, needsResponse: false, result: null }],
    ['warning_closed', { inquiry: true, needsResponse: false, result: 'won' }],
    ['under_review', { inquiry: false, needsResponse: false, result: null }],
    ['won', { needsResponse: false, result: 'won' }],
    ['lost', { needsResponse: false, result: 'lost' }],
    ['prevented', { needsResponse: false, result: 'lost' }],
  ])('%s', (status, expected) => {
    expect(read({ status })).toMatchObject(expected);
  });
});
