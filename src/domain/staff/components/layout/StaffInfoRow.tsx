import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../../../shared/utils/cn';

/** Linha só de leitura com ícone, dentro de um `ListCard` (EN2b, Antes de começar). */
export function StaffInfoRow({
  icon: Icon,
  title,
  sub,
  aside,
  done = false,
}: {
  icon: LucideIcon;
  title: string;
  sub?: string;
  aside?: ReactNode;
  /** Passo feito: o ícone fica verde (EN4). */
  done?: boolean;
}) {
  return (
    <li className="flex min-h-16 items-center gap-3 px-4 py-3.5">
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-app',
          done ? 'text-success' : 'text-ink-muted'
        )}
      >
        <Icon size={18} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body font-semibold text-ink break-words">{title}</span>
        {sub && <span className="block text-meta text-ink-muted break-words">{sub}</span>}
      </span>
      {aside}
    </li>
  );
}
