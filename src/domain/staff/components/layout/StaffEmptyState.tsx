import type { LucideIcon } from 'lucide-react';

/** Estado vazio claro no lugar da lista ("Nada para você agora", "Nenhuma revisão aberta"). */
export function StaffEmptyState({
  icon: Icon,
  title,
  body,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-card border border-line bg-surface px-3 py-7 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-card border border-line bg-app text-ink">
        <Icon size={26} aria-hidden="true" />
      </span>
      <p className="mt-3.5 text-title font-semibold text-ink break-words">{title}</p>
      <p className="mt-1.5 text-meta text-ink-muted break-words">{body}</p>
    </div>
  );
}
