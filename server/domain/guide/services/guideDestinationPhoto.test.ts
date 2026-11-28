import { describe, expect, it, vi } from 'vitest';
import type { GuidePort } from '../ports/guidePort';
import { GuideService } from './guideService';

function setup() {
  const port = { setDestinationPhoto: vi.fn() } as unknown as GuidePort;
  return { port, service: new GuideService(port) };
}

describe('GuideService.setDestinationPhoto (D37 item 16)', () => {
  it('grava a foto do Storage do app com quem trocou e quando', async () => {
    const { port, service } = setup();
    const url = 'https://firebasestorage.googleapis.com/v0/b/app/o/d.webp?alt=media';
    await service.setDestinationPhoto('jericoacoara', url, 'admin-1');
    expect(port.setDestinationPhoto).toHaveBeenCalledWith('jericoacoara', {
      imageUrl: url,
      updatedBy: 'admin-1',
      updatedAt: expect.any(String),
    });
  });

  it('recusa link de fora do app e destino fora da curadoria', async () => {
    const { port, service } = setup();
    await expect(
      service.setDestinationPhoto('prea', 'https://exemplo.com/foto.jpg', 'admin-1')
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(service.setDestinationPhoto('outro', null, 'admin-1')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    expect(port.setDestinationPhoto).not.toHaveBeenCalled();
  });

  it('null volta para a foto padrão', async () => {
    const { port, service } = setup();
    await service.setDestinationPhoto('prea', null, 'admin-1');
    expect(port.setDestinationPhoto).toHaveBeenCalledWith('prea', null);
  });
});
