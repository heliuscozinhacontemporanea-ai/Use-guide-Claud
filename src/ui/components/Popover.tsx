import * as RadixPopover from '@radix-ui/react-popover';
import type { ReactNode } from 'react';
import { cn } from '../../shared/utils/cn';
import { Z_INDEX } from '../../shared/constants/zIndex';

interface PopoverProps {
  trigger: ReactNode;
  children: ReactNode;
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'right' | 'bottom' | 'left';
  className?: string;
  /** Dentro de um modal, o popover precisa ficar acima dele. */
  zIndex?: number;
}

export function Popover({
  trigger,
  children,
  align = 'center',
  side = 'bottom',
  className,
  zIndex = Z_INDEX.dropdown,
}: PopoverProps) {
  return (
    <RadixPopover.Root>
      <RadixPopover.Trigger asChild>{trigger}</RadixPopover.Trigger>

      <RadixPopover.Portal>
        <RadixPopover.Content
          align={align}
          side={side}
          sideOffset={8}
          className={cn(
            'p-4 rounded-card bg-surface border border-line shadow-2xl backdrop-blur-xl text-ink outline-none animate-scale-in data-[state=closed]:animate-scale-out motion-reduce:animate-none max-w-xs w-full origin-(--radix-popover-content-transform-origin)',
            className
          )}
          style={{ zIndex }}
        >
          {children}

          <RadixPopover.Arrow className="fill-surface-solid" />
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
