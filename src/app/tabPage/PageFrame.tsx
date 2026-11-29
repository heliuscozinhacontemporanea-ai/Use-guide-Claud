import type { ReactNode } from 'react';
import { cn } from '../../shared/utils/cn';

/** Coluna da página abaixo do topo principal; a mesma na página aberta e na tela de trás do arraste. */
export function PageFrame({ bare = false, children }: { bare?: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        'max-w-2xl mx-auto w-full',
        bare ? 'pt-0' : 'pt-[calc(env(safe-area-inset-top)+4rem)]'
      )}
    >
      {children}
    </div>
  );
}
