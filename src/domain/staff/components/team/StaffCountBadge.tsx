/** Número de itens esperando a pessoa (concessões para aprovar); o texto ao lado já diz o que é. */
export function StaffCountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span
      aria-hidden="true"
      className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-warn px-2 text-caption font-bold text-app tabular-nums"
    >
      {count}
    </span>
  );
}
