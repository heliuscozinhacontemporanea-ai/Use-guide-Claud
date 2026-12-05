import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ profile: vi.fn(), segments: vi.fn() }));
vi.mock('../factory', () => ({
  partnerAdapter: { getPartnerProfile: m.profile },
  partnerHomeAdapter: { getSegments: m.segments },
}));

import { partnerPanelOpening } from './partnerPanelOpening';

const T0 = 1_000_000;

describe('abertura do painel compartilhada entre o toque e a tela (D40)', () => {
  beforeEach(() => {
    m.profile.mockReset().mockResolvedValue({ id: 'u1' });
    m.segments.mockReset().mockResolvedValue(['tours']);
  });

  it('o toque começa; a tela que abre logo depois usa as mesmas requisições', async () => {
    const touch = partnerPanelOpening('cache-1', T0);
    const screen = partnerPanelOpening('cache-1', T0 + 2_000);
    expect(screen).toBe(touch);
    expect(m.profile).toHaveBeenCalledTimes(1);
    expect(await screen.segments).toEqual(['tours']);
  });

  it('passados 30 s ou outra conta, busca de novo', () => {
    const first = partnerPanelOpening('cache-2', T0);
    expect(partnerPanelOpening('cache-2', T0 + 31_000)).not.toBe(first);
    expect(partnerPanelOpening('outra', T0 + 31_000)).not.toBe(first);
    expect(m.profile).toHaveBeenCalledTimes(3);
  });

  it('falha não fica guardada: a próxima abertura tenta de novo', async () => {
    m.segments.mockRejectedValueOnce(new Error('offline'));
    const failed = partnerPanelOpening('cache-3', T0);
    await expect(failed.segments).rejects.toThrow('offline');
    expect(partnerPanelOpening('cache-3', T0 + 1_000)).not.toBe(failed);
  });
});
