import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  callInternalJob: vi.fn(),
  jobUrlValue: 'https://use-guide.run.app/internal/console/review-close',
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

import './closeStaffReviews';

describe('closeStaffReviews (Cloud Function)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('roda todo dia às 0h15 de Brasília, depois do fim da revisão às 23h59', () => {
    expect(mocks.options).toMatchObject({ schedule: '15 0 * * *', timeZone: 'America/Sao_Paulo' });
  });

  it('chama o job interno do console', async () => {
    await mocks.scheduledHandler?.();
    expect(mocks.callInternalJob).toHaveBeenCalledWith(
      'https://use-guide.run.app/internal/console/review-close',
      'closeStaffReviews'
    );
  });
});
