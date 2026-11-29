import { ChevronRight, type LucideIcon } from 'lucide-react';

/** Linha de lista em cartão (D17), a mesma de Configurações. */
export function MenuRow({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="w-full min-h-14 px-4 py-2 flex items-center gap-3 text-left hover:bg-ink/[0.03] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        <Icon size={20} className="text-ink-muted shrink-0" aria-hidden="true" />
        <span className="flex-1 min-w-0 text-body font-semibold text-ink break-words">{label}</span>
        <ChevronRight size={20} className="text-ink-subtle shrink-0" aria-hidden="true" />
      </button>
    </li>
  );
}
