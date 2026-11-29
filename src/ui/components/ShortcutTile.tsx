import type { ReactNode } from 'react';

interface ShortcutTileProps {
  icon: ReactNode;
  label: string;
  /** Linha com o número ("2 próximas", "1 hoje"); `null` enquanto carrega. */
  summary: ReactNode | null;
  onClick: () => void;
}

/** Atalho em cartão com um número (D19): Ingressos, Reservas, Favoritos, Avaliações. */
export function ShortcutTile({ icon, label, summary, onClick }: ShortcutTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="press p-4 min-h-[116px] rounded-card bg-surface border border-line text-left flex flex-col gap-3 focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
    >
      <span className="w-10 h-10 rounded-control bg-accent-soft text-accent flex items-center justify-center">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-body font-semibold text-ink break-words">{label}</span>
        <span className="block text-meta text-ink-muted">
          {summary === null ? (
            <span
              className="inline-block w-10 h-3 rounded-full bg-ink/10 align-middle"
              aria-hidden="true"
            />
          ) : (
            summary
          )}
        </span>
      </span>
    </button>
  );
}
