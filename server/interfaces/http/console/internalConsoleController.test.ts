import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ closeEndedStaffGrantsApplicationUseCase: vi.fn() }));

vi.mock('../../../application/usecases/console/closeEndedStaffGrantsApplicationUseCase', () => ({
  closeEndedStaffGrantsApplicationUseCase: mocks.closeEndedStaffGrantsApplicationUseCase,
}));

import { InternalConsoleController } from './internalConsoleController';

describe('InternalConsoleController.closeReviews', () => {
  let res: Partial<Response>;
  let statusMock: ReturnType<typeof vi.fn>;
  let jsonMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });
    res = { status: statusMock as unknown as Response['status'] };
  });

  it('devolve 200 com quantas concessões terminaram', async () => {
    mocks.closeEndedStaffGrantsApplicationUseCase.mockResolvedValue({ closed: 3, notReviewed: 2 });
    await InternalConsoleController.closeReviews({} as Request, res as Response);
    expect(statusMock).toHaveBeenCalledWith(200);
    expect(jsonMock).toHaveBeenCalledWith({ closed: 3, notReviewed: 2 });
  });

  it('devolve 500 com código estável, sem a mensagem do erro', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.closeEndedStaffGrantsApplicationUseCase.mockRejectedValue(new Error('firestore down'));
    await InternalConsoleController.closeReviews({} as Request, res as Response);
    expect(statusMock).toHaveBeenCalledWith(500);
    const body = jsonMock.mock.calls[0]?.[0];
    expect(body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(body)).not.toContain('firestore down');
    spy.mockRestore();
  });
});
