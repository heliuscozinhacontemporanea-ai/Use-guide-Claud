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
      <Icon size={32} className="mx-auto text-ink" aria-hidden="true" />
      <h2 className="mt-3.5 text-title font-semibold text-ink break-words">{title}</h2>
      <p className="mt-1.5 text-meta text-ink-muted break-words">{body}</p>
      {children}
    </div>
  );
}
