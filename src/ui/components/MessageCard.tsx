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

export interface MessageAction {
  label: string;
  onAction: () => void;
  disabled?: boolean;
}

export interface MessageCardProps {
  icon: LucideIcon;
  /** Cor do ícone, pelo que a mensagem diz: deu certo, em espera ou recusado. */
  tone?: keyof typeof TONE;
  /** Ícone girando enquanto a tela se atualiza sozinha. */
  spinning?: boolean;
  title: string;
  /** `h1` numa página própria; `h2` dentro de outra tela. */
  heading?: 'h1' | 'h2';
  description: string;
  /** Fatos abaixo do texto (ex.: `KeyValueList` com o pedido e o valor). */
  children?: ReactNode;
  action?: MessageAction;
  secondary?: MessageAction;
  /** O texto muda sem a pessoa agir: o leitor de tela anuncia a troca. */
  live?: boolean;
  /** `false` dentro de um cartão que já existe: a mensagem usa a moldura dele. */
  framed?: boolean;
}

/** Cartão de aviso com ícone, texto, fatos e até duas ações. */
export function MessageCard({
  icon: Icon,
  tone = 'accent',
  spinning = false,
  title,
  heading: Heading = 'h2',
  description,
  children,
  action,
  secondary,
  live = false,
  framed = true,
}: MessageCardProps) {
  const Frame = framed ? GlassCard : 'div';
  return (
    <Frame
      className={cn('flex flex-col items-center text-center gap-4', framed ? 'p-6 sm:p-8' : 'py-2')}
    >
      <Icon
        size={28}
        className={cn(TONE[tone], spinning && 'animate-spin motion-reduce:animate-none')}
        aria-hidden="true"
      />
      <div role={live ? 'status' : undefined} className="w-full flex flex-col gap-4">
        {/* Com a letra a 200%, a palavra mais longa quebra em vez de sair do cartão (DESIGN.md P17). */}
        <Heading className="text-heading font-display font-bold text-ink break-words hyphens-auto">
          {title}
        </Heading>
        <p className="text-body text-ink-muted">{description}</p>
      </div>
      {children && <div className="w-full">{children}</div>}
      {(action || secondary) && (
        // A grade deixa os dois botões com a largura do maior texto.
        <div className="grid gap-3">
          {action && (
            <button
              type="button"
              disabled={action.disabled}
              onClick={action.onAction}
              className={cn(BUTTON_PRIMARY, 'min-h-12 px-6')}
            >
              {action.label}
            </button>
          )}
          {secondary && (
            <button
              type="button"
              disabled={secondary.disabled}
              onClick={secondary.onAction}
              className={cn(BUTTON_SECONDARY, 'min-h-12 px-6')}
            >
              {secondary.label}
            </button>
          )}
        </div>
      )}
    </Frame>
  );
}
