import { LockKeyhole, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../../../shared/utils/cn';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { StaffConsoleMark } from '../layout/StaffConsoleMark';
import { ConsoleNote } from '../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';

/**
 * Resultado de um link de e-mail (CA1, CA2b, CA3, CA3b) ou o aviso para tentar de novo: ícone grande,
 * título, explicação e uma ação só, fixa embaixo. `accent` quando deu certo; `muted` quando não.
 */
export function StaffActionNotice({
  icon: Icon,
  tone,
  heading,
  body,
  note,
  action,
}: {
  icon: LucideIcon;
  tone: 'accent' | 'muted';
  heading: string;
  body: ReactNode;
  note?: string;
  action: { label: string; icon?: LucideIcon; onClick: () => void };
}) {
  const ActionIcon = action.icon;
  return (
    <ConsoleScreen
      navBar={false}
      footer={
        <button
          type="button"
          onClick={action.onClick}
          className={cn(
            BUTTON_PRIMARY,
            'w-full min-h-[52px] text-base inline-flex items-center justify-center gap-2'
          )}
        >
          {ActionIcon && <ActionIcon size={20} aria-hidden="true" />}
          {action.label}
        </button>
      }
    >
      <StaffConsoleMark />
      <div className="pt-7 text-center">
        <span
          className={cn(
            'mx-auto flex h-16 w-16 items-center justify-center rounded-card',
            tone === 'accent' ? 'bg-accent-soft text-accent' : 'bg-surface text-ink-muted'
          )}
        >
          <Icon size={30} aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-heading font-bold tracking-tight text-ink break-words">
          {heading}
        </h1>
        <p className="mt-2 text-body text-ink-muted break-words">{body}</p>
      </div>
      {note && (
        <div className="mt-5">
          <ConsoleNote icon={LockKeyhole}>{note}</ConsoleNote>
        </div>
      )}
    </ConsoleScreen>
  );
}
