import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ agenda: vi.fn() }));
vi.mock('./getPartnerAgendaUseCase', () => ({ getPartnerAgendaUseCase: m.agenda }));

import { findPartnerAgendaItemUseCase } from './findPartnerAgendaItemUseCase';

describe('item da Agenda de um aviso (D41)', () => {
  beforeEach(() => {
    m.agenda.mockReset();
  });

  it('busca do dia anterior ao seguinte e acha pelo tipo e pelo id', async () => {
    m.agenda.mockResolvedValue([
      { kind: 'slot', id: 'occ-1' },
      { kind: 'session', id: 'occ-1' },
    ]);
    const found = await findPartnerAgendaItemUseCase(
      { kind: 'session', id: 'occ-1' },
      '2026-12-06'
    );
    expect(found).toEqual({ kind: 'session', id: 'occ-1' });
    expect(m.agenda).toHaveBeenCalledWith('2026-12-05T00:00:00.000Z', '2026-12-08T00:00:00.000Z');
  });

  it('item cancelado ou de outra conta: nada a abrir', async () => {
    m.agenda.mockResolvedValue([{ kind: 'slot', id: 's2' }]);
    expect(await findPartnerAgendaItemUseCase({ kind: 'slot', id: 's1' }, '2026-12-06')).toBeNull();
  });
});
