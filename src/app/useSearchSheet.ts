import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

/**
 * Busca aberta, guardada na URL (`?search=1`): cada camada no histórico (DESIGN.md P19). Aberta por um
 * toque aqui, a entrada é nossa e fechar é voltar; aberta por link, ela some no lugar.
 */
export function useSearchSheet(): { isOpen: boolean; open: () => void; close: () => void } {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const isOpen = searchParams.get('search') === '1';
  const openedHere = useRef(false);

  useEffect(() => {
    if (!isOpen) openedHere.current = false;
  }, [isOpen]);

  const open = () => {
    openedHere.current = true;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('search', '1');
      return next;
    });
  };

  const close = () => {
    if (openedHere.current) {
      openedHere.current = false;
      navigate(-1);
      return;
    }
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('search');
        return next;
      },
      { replace: true }
    );
  };

  return { isOpen, open, close };
}
