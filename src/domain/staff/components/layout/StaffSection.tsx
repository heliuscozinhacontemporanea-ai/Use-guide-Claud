import type { ReactNode } from 'react';
import { cn } from '../../../../shared/utils/cn';

/**
 * Bloco de uma tela do console com o rótulo acima ("Para você", "Papéis", "Pessoas · 2"); `aside` vai
 * à direita do rótulo ("faltam 3") e desce para baixo dele quando não cabe.
 */
export function StaffSection({
  title,
  aside,
  children,
  className,
}: {
  title: string;
  aside?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('mt-6 min-w-0', className)}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 px-1">
        <h2 className="text-meta font-semibold text-ink-muted break-words">{title}</h2>
        {aside && <span className="text-meta text-ink-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}
