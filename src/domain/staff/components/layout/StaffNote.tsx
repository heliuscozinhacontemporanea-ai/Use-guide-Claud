import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../../../shared/utils/cn';

/** Quadro de aviso das telas de entrada e do primeiro acesso; `info` para o que protege a conta. */
export function StaffNote({
  icon: Icon,
  tone = 'neutral',
  children,
}: {
  icon: LucideIcon;
  tone?: 'neutral' | 'info';
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-card border px-3.5 py-3 text-meta',
        tone === 'info'
          ? 'border-info-line bg-info-soft text-info'
          : 'border-line bg-surface text-ink-muted'
      )}
    >
      <Icon size={16} aria-hidden="true" className="mt-px shrink-0" />
      <p className="min-w-0 break-words">{children}</p>
    </div>
  );
}
