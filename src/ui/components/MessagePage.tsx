import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../shared/utils/cn';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../styles/controls';
import { GlassCard } from './GlassCard';

const TONE = {
  accent: 'text-accent',
  success: 'text-success',
  warn: 'text-warn',
  danger: 'text-danger',
} as const;

interface MessagePageProps {
  icon: LucideIcon;
  /** Cor do ícone, pelo que a página diz: deu certo, em espera ou recusado. */
  tone?: keyof typeof TONE;
  title: string;
  description: string;
  /** Fatos abaixo do texto (ex.: `KeyValueList` com o pedido e o valor). */
  children?: ReactNode;
  actionLabel: string;
  onAction: () => void;
  secondary?: { label: string; onAction: () => void };
}

/** Página simples de aviso (não encontrada, resultado de pagamento) com uma ação principal. */
export function MessagePage({
  icon: Icon,
  tone = 'accent',
  title,
  description,
  children,
  actionLabel,
  onAction,
  secondary,
}: MessagePageProps) {
  return (
    <div className="px-4 py-16 max-w-lg mx-auto">
      <GlassCard className="p-6 sm:p-8 flex flex-col items-center text-center gap-4">
        <Icon size={28} className={TONE[tone]} aria-hidden="true" />
        <h1 className="text-heading font-display font-bold text-ink">{title}</h1>
        <p className="text-body text-ink-muted">{description}</p>
        {children && <div className="w-full">{children}</div>}
        {/* A grade deixa os dois botões com a largura do maior texto. */}
        <div className="grid gap-3">
          <button type="button" onClick={onAction} className={cn(BUTTON_PRIMARY, 'min-h-12 px-6')}>
            {actionLabel}
          </button>
          {secondary && (
            <button
              type="button"
              onClick={secondary.onAction}
              className={cn(BUTTON_SECONDARY, 'min-h-12 px-6')}
            >
              {secondary.label}
            </button>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
