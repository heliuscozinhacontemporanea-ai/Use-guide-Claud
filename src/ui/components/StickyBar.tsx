import type { ReactNode } from 'react';
import { cn } from '../../shared/utils/cn';
import { useKeyboardInset } from '../hooks/useKeyboardInset';

/**
 * Ação principal sempre à vista no pé da página (escolher, dizer quem vai e pagar). As medidas vêm da
 * página que a contém (`--page-gap-x`, `--page-gap-b`): a faixa vai de ponta a ponta e respeita a área
 * segura. Onde a página já tem a barra de abas por cima, `--bar-position: relative` a deixa no fluxo.
 */
export function StickyBar({ children, className }: { children: ReactNode; className?: string }) {
  const keyboard = useKeyboardInset();
  return (
    <div
      data-sticky-bar
      className={cn(
        'z-10 mt-auto [position:var(--bar-position,sticky)] bottom-0 bg-app pt-2',
        'before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-gradient-to-t before:from-app before:to-transparent',
        '-mx-[var(--page-gap-x,0px)] px-[var(--page-gap-x,0px)] -mb-[var(--page-gap-b,0px)] pb-[max(var(--page-gap-b,0px)-1rem,0px)]',
        className
      )}
      style={keyboard ? { transform: `translateY(-${keyboard}px)` } : undefined}
    >
      {children}
    </div>
  );
}
