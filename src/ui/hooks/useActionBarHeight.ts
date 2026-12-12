import { type RefObject, useEffect } from 'react';

/** Variável CSS com a altura da barra de ação fixa no pé da tela; os avisos (`Toast`) ficam acima dela. */
export const ACTION_BAR_HEIGHT_VAR = '--action-bar-height';

// Numa pilha de telas (`PushStack`), a de baixo continua montada com a própria barra: vale a maior.
const heights = new Map<symbol, number>();

function publish(): void {
  const tallest = Math.max(0, ...heights.values());
  const root = document.documentElement.style;
  if (tallest > 0) root.setProperty(ACTION_BAR_HEIGHT_VAR, `${tallest}px`);
  else root.removeProperty(ACTION_BAR_HEIGHT_VAR);
}

/**
 * Publica a altura da barra de ação fixa embaixo, mais o que o teclado cobre (DESIGN.md P21), para um
 * aviso não ficar por cima da ação principal e bloquear o toque nela.
 */
export function useActionBarHeight(bar: RefObject<HTMLElement | null>, keyboardInset = 0): void {
  useEffect(() => {
    const element = bar.current;
    if (!element) return;
    const key = Symbol('actionBar');
    const measure = () => {
      heights.set(key, Math.round(element.getBoundingClientRect().height) + keyboardInset);
      publish();
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(element);
    return () => {
      observer?.disconnect();
      heights.delete(key);
      publish();
    };
  }, [bar, keyboardInset]);
}
