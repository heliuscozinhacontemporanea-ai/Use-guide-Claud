export interface TimelineItem {
  id: string;
  title: string;
  /** Quem e quando, já traduzido. */
  meta: string;
  detail?: string | null;
}

/** Passos em ordem, ligados por uma linha: o que aconteceu, quando e, se houver, o detalhe. */
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="px-1">
      {items.map((item, index) => (
        <li key={item.id} className="relative flex gap-4 pb-5 last:pb-0">
          {index < items.length - 1 && (
            <span aria-hidden="true" className="absolute left-[3px] top-5 bottom-0 w-px bg-line" />
          )}
          <span aria-hidden="true" className="mt-2 size-[7px] shrink-0 rounded-full bg-ink/40" />
          <div className="min-w-0 flex-1">
            <p className="text-body font-semibold text-ink break-words">{item.title}</p>
            <p className="text-meta text-ink-muted break-words">{item.meta}</p>
            {item.detail && (
              <p className="mt-0.5 text-meta text-ink [overflow-wrap:anywhere]">{item.detail}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
