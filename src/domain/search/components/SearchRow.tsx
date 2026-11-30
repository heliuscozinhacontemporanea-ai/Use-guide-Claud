import type { ReactNode } from 'react';
import { VerifiedBadge } from '../../../ui/components/VerifiedBadge';

/** Linha de resultado da busca: foto, nome (com o selo), uma linha de informação e outra opcional. */
export function SearchRow({
  photo,
  title,
  meta,
  note,
  sealed = false,
  onSelect,
}: {
  photo: string;
  title: string;
  meta: ReactNode;
  note?: string;
  sealed?: boolean;
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className="press w-full flex items-center gap-3 py-2 text-left rounded-control focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        <img
          src={photo}
          alt=""
          width={56}
          height={56}
          loading="lazy"
          decoding="async"
          className="w-14 h-14 shrink-0 rounded-control object-cover bg-surface"
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-body font-semibold text-ink">
            <span className="truncate">{title}</span>
            {sealed && <VerifiedBadge size="sm" />}
          </span>
          <span className="flex items-center gap-1 text-meta text-ink-muted truncate">{meta}</span>
          {note && <span className="block text-meta text-ink-muted">{note}</span>}
        </span>
      </button>
    </li>
  );
}
