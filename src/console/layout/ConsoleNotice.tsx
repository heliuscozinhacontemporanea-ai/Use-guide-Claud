import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** Aviso centrado com ícone (sem acesso, nada para você, console indisponível), nos dois temas. */
export function ConsoleNotice({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="px-3 py-7 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-control border border-line bg-surface text-ink">
        <Icon size={26} aria-hidden="true" />
      </span>
      <h2 className="mt-3.5 text-title font-semibold text-ink break-words">{title}</h2>
      <p className="mt-1.5 text-meta text-ink-muted break-words">{body}</p>
      {children}
    </div>
  );
}
