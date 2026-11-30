import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export interface TabPageBackTarget {
  pathname: string;
  search: string;
  /** Volta pelo histórico (tira a entrada, P19); aberta por link, troca pela raiz da aba. */
  viaHistory: boolean;
}

/** Posição da tela no histórico do app: o react-router grava `idx` no `history.state`. */
function historyIndex(): number {
  const idx = (window.history.state as { idx?: unknown } | null)?.idx;
  return typeof idx === 'number' ? idx : 0;
}

/**
 * Para onde volta uma página aberta dentro da aba (P18, P19): a tela anterior do histórico do app
 * ou, quando a página foi aberta por link, a raiz da aba.
 */
export function useTabPageBack(rootPath: string): {
  target: TabPageBackTarget;
  goBack: () => void;
} {
  const location = useLocation();
  const navigate = useNavigate();
  const visited = useRef(new Map<number, { pathname: string; search: string }>());

  useEffect(() => {
    visited.current.set(historyIndex(), { pathname: location.pathname, search: location.search });
  }, [location.pathname, location.search]);

  const index = historyIndex();
  const previous = index > 0 ? visited.current.get(index - 1) : undefined;
  const target: TabPageBackTarget =
    index > 0
      ? { ...(previous ?? { pathname: rootPath, search: '' }), viaHistory: true }
      : { pathname: rootPath, search: '', viaHistory: false };

  const { viaHistory } = target;
  const goBack = useCallback(() => {
    if (viaHistory) navigate(-1);
    else navigate(rootPath, { replace: true });
  }, [navigate, rootPath, viaHistory]);

  return { target, goBack };
}
