import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../../shared/utils/cn';

/** Aviso no alto da compra ou da venda sobre o dinheiro dela: a situação, o que muda e o que fazer. */
export function MoneyNoticeCard({
  icon: Icon,
  tone,
  title,
  lines,
  children,
}: {
  icon: LucideIcon;
  tone: string;
  title: string;
  lines: string[];
  children?: ReactNode;
}) {
  return (
    <div className="rounded-card border border-sheet-card-line bg-sheet-card p-4">
      <h4 className={cn('flex items-start gap-2 text-title font-bold', tone)}>
        <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
        <span className="min-w-0 break-words">{title}</span>
      </h4>
      {lines.map((line) => (
        <p key={line} className="mt-1.5 text-body text-ink-muted [overflow-wrap:anywhere]">
          {line}
        </p>
      ))}
      {children}
    </div>
  );
}
