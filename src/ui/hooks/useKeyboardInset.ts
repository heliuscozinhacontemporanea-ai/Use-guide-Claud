import { useEffect, useState } from 'react';

/**
 * Quanto do pé da tela o teclado cobre, em px (DESIGN.md P21). No Android, com
 * `interactive-widget=resizes-content`, a tela já encolhe e o valor fica 0. O Safari do iPhone ignora
 * essa opção: o teclado cobre a tela por cima, e só a `visualViewport` mostra quanto.
 * Referência: https://developer.mozilla.org/docs/Web/API/VisualViewport
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      const covered = window.innerHeight - viewport.height - viewport.offsetTop;
      setInset(Math.max(0, Math.round(covered)));
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, []);
  return inset;
}
