import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../../../shared/utils/cn';

const TONE = {
  neutral: 'border-line bg-surface text-ink-muted',
  info: 'border-info-line bg-info-soft text-info',
  warn: 'border-warn-line bg-warn-soft text-warn',
  danger: 'border-danger-line bg-danger-soft text-danger',
} as const;

/**
 * Quadro de aviso do console: `info` para o que protege a conta, `warn` para o que não se desfaz (o
 * link do convite aparece uma vez só), `danger` para o que impediu a ação (os grupos mudaram, D46).
 */
export function StaffNote({
  icon: Icon,
  tone = 'neutral',
  children,
}: {
  icon: LucideIcon;
  tone?: keyof typeof TONE;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-card border px-3.5 py-3 text-meta',
        TONE[tone]
      )}
    >
      <Icon size={16} aria-hidden="true" className="mt-px shrink-0" />
      <p className="min-w-0 break-words">{children}</p>
    </div>
  );
}
