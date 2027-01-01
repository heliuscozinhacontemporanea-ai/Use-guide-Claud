import { useTranslation } from 'react-i18next';
import { cn } from '../../shared/utils/cn';
import { prefetchConsoleTool } from '../lazy/consoleScreens';
import type { ConsoleTool, ConsoleToolId } from './consoleTools';

/** Selo de "para você" num ladrilho ou no trilho; `bg-warn` com `text-app` tem contraste nos dois temas. */
export function ConsoleToolBadge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        'absolute flex h-5 min-w-5 items-center justify-center rounded-full bg-warn px-1.5 text-caption font-bold text-app tabular-nums',
        className
      )}
    >
      {count}
    </span>
  );
}

/** Ladrilhos das ferramentas no Início do celular (IN0): a de agora invertida, como as abas. */
export function ConsoleTiles({
  tools,
  active,
  badges,
  onOpen,
}: {
  tools: readonly ConsoleTool[];
  active: ConsoleToolId | null;
  badges: Partial<Record<ConsoleToolId, number>>;
  onOpen: (tool: ConsoleTool) => void;
}) {
  const { t } = useTranslation();
  // Até cinco cabem numa linha; com mais, quatro por linha, para o nome não quebrar no meio.
  const columns =
    tools.length > 5 ? undefined : { gridTemplateColumns: `repeat(${tools.length}, 1fr)` };
  return (
    <nav aria-label={t('brand.tools')} className="mt-4">
      <ul className={cn('grid gap-2', tools.length > 5 && 'grid-cols-4')} style={columns}>
        {tools.map((tool) => {
          const on = tool.id === active;
          const count = badges[tool.id] ?? 0;
          const Icon = tool.icon;
          const name = t(`tools.${tool.id}.name`);
          return (
            <li key={tool.id}>
              <button
                type="button"
                onClick={() => onOpen(tool)}
                onPointerEnter={() => prefetchConsoleTool(tool.id)}
                onPointerDown={() => prefetchConsoleTool(tool.id)}
                onFocus={() => prefetchConsoleTool(tool.id)}
                aria-current={on ? 'page' : undefined}
                aria-label={count > 0 ? `${name} (${count})` : undefined}
                className={cn(
                  'press relative flex min-h-16 w-full flex-col items-center justify-center gap-1 rounded-card border px-1 py-2 text-meta focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none',
                  on
                    ? 'border-transparent bg-ink font-semibold text-app'
                    : 'border-line bg-surface text-ink-muted'
                )}
              >
                <Icon size={20} aria-hidden="true" />
                <span className="max-w-full break-words text-center">{name}</span>
                <ConsoleToolBadge count={count} className="right-2 top-1.5" />
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
