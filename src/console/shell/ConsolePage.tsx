import type { ReactNode } from 'react';
import { NAV_BAR_HEIGHT } from '../../ui/layouts/stack/StackNavBar';

/**
 * Raiz de uma ferramenta no celular, dentro da pilha (entrada `bare`): largura de leitura e o espaço
 * da barra do topo quando ela existe (o Início não tem; começa no próprio cabeçalho).
 */
export function ConsolePage({ children, navBar }: { children: ReactNode; navBar: boolean }) {
  return (
    <div className="min-h-full" style={{ paddingTop: navBar ? NAV_BAR_HEIGHT + 8 : 0 }}>
      <div className="w-full max-w-md mx-auto px-4 md:px-6 pb-[calc(var(--page-safe-bottom,env(safe-area-inset-bottom,0px))+1.5rem)]">
        {children}
      </div>
    </div>
  );
}
