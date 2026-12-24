import { beforeEach, describe, expect, it, vi } from 'vitest';
import { leaveStaleEntries } from './leaveStaleEntries';

describe('histórico de antes de o app recarregar', () => {
  beforeEach(() => window.history.pushState({ idx: 3 }, '', '/passeios?item=1'));

  it('volta por cima de todos os passos e folhas, até a tela de base', async () => {
    window.history.pushState({ idx: 3, ugPages: ['reserva#1'] }, '');
    window.history.pushState({ idx: 3, ugPages: ['reserva#1'], ugSheets: ['entrar'] }, '');
    await leaveStaleEntries();
    expect(window.history.state).toEqual({ idx: 3 });
    expect(window.location.search).toBe('?item=1');
  });

  it('sem nada aberto antes, não mexe no histórico nem atrasa a abertura', async () => {
    const go = vi.spyOn(window.history, 'go');
    await leaveStaleEntries();
    expect(go).not.toHaveBeenCalled();
    go.mockRestore();
  });

  it('navegador que não avisa a volta: o app abre do mesmo jeito', async () => {
    const go = vi.spyOn(window.history, 'go').mockImplementation(() => {});
    window.history.pushState({ ugSheets: ['entrar'] }, '');
    await expect(leaveStaleEntries()).resolves.toBeUndefined();
    expect(go).toHaveBeenCalledWith(-1);
    go.mockRestore();
  });
});
