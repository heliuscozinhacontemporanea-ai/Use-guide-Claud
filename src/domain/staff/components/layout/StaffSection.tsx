import type { ReactNode } from 'react';
import { cn } from '../../../../shared/utils/cn';

/** Bloco de uma tela do console com o rótulo acima ("Para você", "Papéis", "Pessoas · 2"). */
export function StaffSection({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('mt-6 min-w-0', className)}>
      <h2 className="mb-2 px-1 text-meta font-semibold text-ink-muted break-words">{title}</h2>
      {children}
    </section>
  );
}
