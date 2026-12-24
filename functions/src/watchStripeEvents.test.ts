import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  callInternalJob: vi.fn(),
  jobUrlValue: 'https://use-guide.run.app/internal/payments/webhook-watch',
  options: undefined as { schedule?: string; timeZone?: string } | undefined,
  scheduledHandler: undefined as (() => Promise<void>) | undefined,
}));

vi.mock('firebase-functions/params', () => ({
  defineString: () => ({ value: () => mocks.jobUrlValue }),
  defineSecret: () => ({ value: () => 'test-secret' }),
}));

vi.mock('firebase-functions/v2/scheduler', () => ({
  onSchedule: vi.fn((options: { schedule?: string }, handler: () => Promise<void>) => {
    mocks.options = options;
    mocks.scheduledHandler = handler;
    return handler;
  }),
}));

vi.mock('./callInternalJob', () => ({
  callInternalJob: mocks.callInternalJob,
  internalJobKey: { value: () => 'test-secret' },
}));

import './watchStripeEvents';

describe('watchStripeEvents (Cloud Function)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('roda a cada 5 minutos', () => {
    expect(mocks.options).toMatchObject({ schedule: '*/5 * * * *' });
  });

  it('chama o vigia dos avisos do Stripe', async () => {
    await mocks.scheduledHandler?.();
    expect(mocks.callInternalJob).toHaveBeenCalledWith(
      'https://use-guide.run.app/internal/payments/webhook-watch',
      'watchStripeEvents'
    );
  });
});
