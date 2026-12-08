import type { LucideIcon } from 'lucide-react';
import { ChevronRight } from 'lucide-react';
import { StatusText } from '../../../../ui/components/StatusText';

/** Linha tocável com ícone e, se faltar fazer, o status com ponto (EN4). */
export function StaffNavRow({
  icon: Icon,
  title,
  sub,
  pending,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  sub?: string;
  /** Texto do status "falta", em âmbar. */
  pending?: string;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="press flex w-full min-h-16 items-center gap-3 px-4 py-3.5 text-left focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-app text-ink-muted">
          <Icon size={18} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-body font-semibold text-ink break-words">{title}</span>
          {sub && <span className="block text-meta text-ink-muted break-words">{sub}</span>}
        </span>
        {pending && <StatusText tone="warn">{pending}</StatusText>}
        <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-ink-subtle" />
      </button>
    </li>
  );
}
