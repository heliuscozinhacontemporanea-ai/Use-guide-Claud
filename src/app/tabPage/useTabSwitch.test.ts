import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { NavTab } from '../../shared/constants/navigation';
import { useTabSwitch } from './useTabSwitch';

const setup = (pageKey: string, tab: NavTab | null) =>
  renderHook(({ pageKey, tab }) => useTabSwitch(pageKey, tab), {
    initialProps: { pageKey, tab },
  });

describe('useTabSwitch (DESIGN.md §9.1)', () => {
  it('trocar de aba pela barra troca na hora até a página seguinte', () => {
    const { result, rerender } = setup('experiences', 'experiences');
    expect(result.current).toBe(false);
    rerender({ pageKey: 'services', tab: 'services' });
    expect(result.current).toBe(true);
    // A página nova monta num render seguinte (AnimatePresence em "wait"): continua valendo.
    rerender({ pageKey: 'services', tab: 'services' });
    expect(result.current).toBe(true);
  });

  it('abrir uma página dentro da mesma aba continua esmaecendo', () => {
    const { result, rerender } = setup('/', 'explore');
    rerender({ pageKey: '/destinos/prea', tab: 'explore' });
    expect(result.current).toBe(false);
  });

  it('depois de uma troca de aba, a página seguinte na mesma aba volta a esmaecer', () => {
    const { result, rerender } = setup('experiences', 'experiences');
    rerender({ pageKey: '/', tab: 'explore' });
    expect(result.current).toBe(true);
    rerender({ pageKey: '/destinos/prea', tab: 'explore' });
    expect(result.current).toBe(false);
  });

  it('entrar ou sair de uma tela fora das abas não conta como troca de aba', () => {
    const { result, rerender } = setup('/', 'explore');
    rerender({ pageKey: '/checkout/result', tab: null });
    expect(result.current).toBe(false);
    rerender({ pageKey: 'services', tab: 'services' });
    expect(result.current).toBe(false);
  });
});
