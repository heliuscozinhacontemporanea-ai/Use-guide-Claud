import { type ReactNode, useEffect, useRef } from 'react';
import { useActionBarHeight } from '../../../../ui/hooks/useActionBarHeight';
import { useKeyboardInset } from '../../../../ui/hooks/useKeyboardInset';
import { NAV_BAR_HEIGHT } from '../../../../ui/layouts/stack/StackNavBar';

/**
 * Tela do console dentro da pilha (`PushStack`, entrada `bare`): conteúdo na largura de formulário e a
 * ação principal fixa embaixo, que sobe com o teclado (DESIGN.md §8, P21). Sem a barra do topo
 * (`navBar` falso), a tela começa no próprio cabeçalho (EN1, CV1).
 */
export function StaffPage({
  children,
  footer,
  navBar = true,
}: {
  children: ReactNode;
  footer?: ReactNode;
  navBar?: boolean;
}) {
  const inset = useKeyboardInset();
  const page = useRef<HTMLDivElement>(null);

  // O campo com foco sobe para o meio da tela, acima do teclado e da ação.
  useEffect(() => {
    if (inset === 0) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && page.current?.contains(active)) {
      active.scrollIntoView({ block: 'center' });
    }
  }, [inset]);

  return (
    <div
      ref={page}
      className="min-h-full flex flex-col"
      style={{ paddingTop: navBar ? NAV_BAR_HEIGHT + 8 : 0 }}
    >
      <div
        className="w-full max-w-md mx-auto flex-1 px-4 md:px-6 pb-6"
        style={inset ? { paddingBottom: inset + 24 } : undefined}
      >
        {children}
      </div>
      {footer && <StaffActionBar inset={inset}>{footer}</StaffActionBar>}
    </div>
  );
}

function StaffActionBar({ children, inset }: { children: ReactNode; inset: number }) {
  const bar = useRef<HTMLDivElement>(null);
  useActionBarHeight(bar, inset);
  return (
    <div
      ref={bar}
      className="sticky bottom-0 z-10 bg-gradient-to-t from-app from-75% to-transparent"
      style={inset ? { transform: `translateY(-${inset}px)` } : undefined}
    >
      <div className="w-full max-w-md mx-auto px-4 md:px-6 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] flex flex-col gap-2">
        {children}
      </div>
    </div>
  );
}
