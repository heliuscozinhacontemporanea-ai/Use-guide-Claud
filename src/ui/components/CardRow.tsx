import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../shared/utils/cn';

/**
 * Ícone da linha num quadrado de 36 px; `done` deixa verde (passo feito, EN4) e `warn`, âmbar (o que pede
 * atenção, como um grupo sem quem cuida).
 */
export function CardRowIcon({
  icon: Icon,
  done = false,
  warn = false,
}: {
  icon: LucideIcon;
  done?: boolean;
  warn?: boolean;
}) {
  return (
    <span
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-app',
        done ? 'text-success' : warn ? 'text-warn' : 'text-ink-muted'
      )}
    >
      <Icon size={18} aria-hidden="true" />
    </span>
  );
}

/**
 * Linha de um `ListCard` com ícone ou avatar à esquerda (console da equipe): título, linha de apoio e o
 * que vai à direita (status, selo, data). Com `onClick`, a linha inteira é o botão e ganha a seta. Sem
 * espaço para tudo lado a lado (320 px, francês, texto a 200%), o que vai à direita desce para baixo do
 * texto, e o texto desce para baixo do ícone, em vez de espremer o título até partir palavras (P17).
 */
export function CardRow({
  leading,
  title,
  sub,
  aside,
  onClick,
}: {
  leading?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  aside?: ReactNode;
  onClick?: () => void;
}) {
  const body = (
    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
      {leading}
      <span className="flex min-w-0 grow basis-28 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="min-w-0 grow basis-28">
          <span className="block text-body font-semibold text-ink break-words">{title}</span>
          {sub && <span className="block text-meta text-ink-muted break-words">{sub}</span>}
        </span>
        {aside && <span className="max-w-full shrink-0">{aside}</span>}
      </span>
    </span>
  );
  const layout = 'flex w-full min-h-16 items-center gap-3 px-4 py-3.5 text-left';
  if (!onClick) return <li className={layout}>{body}</li>;
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'press focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-400/50 focus-visible:outline-none',
          layout
        )}
      >
        {body}
        <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-ink-subtle" />
      </button>
    </li>
  );
}
