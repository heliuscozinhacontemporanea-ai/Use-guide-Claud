import { BriefcaseBusiness } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Z_INDEX } from '../../shared/constants/zIndex';
import { cn } from '../../shared/utils/cn';
import { prefetchConsoleTool } from '../lazy/consoleScreens';
import { ConsoleToolBadge } from './ConsoleTiles';
import type { ConsoleTool, ConsoleToolId } from './consoleTools';

/** Trilho de ferramentas no computador (DESIGN.md §12, PC0): fica parado; a pilha anda à direita. */
export function ConsoleRail({
  tools,
  active,
  badges,
  onOpen,
}: {
  tools: readonly ConsoleTool[];
  active: ConsoleToolId;
  badges: Partial<Record<ConsoleToolId, number>>;
  onOpen: (tool: ConsoleTool) => void;
}) {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t('brand.tools')}
      style={{ zIndex: Z_INDEX.header }}
      className="fixed inset-y-0 left-0 flex w-[76px] flex-col items-center gap-1 border-r border-line bg-surface py-3.5"
    >
      <span className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-control border border-line bg-app text-ink">
        <BriefcaseBusiness size={22} aria-hidden="true" />
      </span>
      {tools.map((tool) => {
        const on = tool.id === active;
        const count = badges[tool.id] ?? 0;
        const Icon = tool.icon;
        const name = t(`tools.${tool.id}.name`);
        return (
          <button
            key={tool.id}
            type="button"
            onClick={() => onOpen(tool)}
            onPointerEnter={() => prefetchConsoleTool(tool.id)}
            onPointerDown={() => prefetchConsoleTool(tool.id)}
            onFocus={() => prefetchConsoleTool(tool.id)}
            aria-current={on ? 'page' : undefined}
            aria-label={count > 0 ? `${name} (${count})` : undefined}
            className={cn(
              'press relative flex min-h-[54px] w-16 flex-col items-center justify-center gap-0.5 rounded-control px-1 text-caption focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none',
              on ? 'bg-ink font-semibold text-app' : 'text-ink-muted hover:text-ink'
            )}
          >
            <Icon size={20} aria-hidden="true" />
            <span className="max-w-full break-words text-center">{name}</span>
            <ConsoleToolBadge count={count} className="right-0.5 top-0.5" />
          </button>
        );
      })}
    </nav>
  );
}
