import { type ClipboardEvent, type KeyboardEvent, useEffect, useEffectEvent, useRef } from 'react';
import { cn } from '../../shared/utils/cn';

interface CodeBoxesInputProps {
  /** Prefixo fixo da tela (ex.: `PASS`), só para leitura; não faz parte do valor. */
  prefix?: string;
  length: number;
  /** Caracteres aceitos; o resto é recusado enquanto a pessoa digita. */
  alphabet: string;
  value: string;
  onChange: (value: string) => void;
  /** Chamado quando a última caixa é preenchida. */
  onComplete?: (value: string) => void;
  label: string;
  /** Rótulo de cada caixa para leitor de tela, ex.: "Caractere 1 de 6". */
  boxLabel: (index: number) => string;
  disabled?: boolean;
  /** Código recusado: borda de erro, e a digitação seguinte recomeça do zero. */
  invalid?: boolean;
  /** Id da mensagem que explica a recusa. */
  describedBy?: string;
  /** Leva o foco à primeira caixa ao aparecer e a cada recusa. */
  autoFocusFirst?: boolean;
  /** Caixas de ponta a ponta da folha, para 6 caracteres ou menos. */
  wide?: boolean;
  /** Teclado do celular: `numeric` para código só de números (ex.: o do app autenticador). */
  inputMode?: 'text' | 'numeric';
}

/** Código em caixas, como o de verificação de apps (D20): maiúsculas, avanço e colar inteiro. */
export function CodeBoxesInput({
  prefix,
  length,
  alphabet,
  value,
  onChange,
  onComplete,
  label,
  boxLabel,
  disabled,
  inputMode = 'text',
  invalid = false,
  describedBy,
  autoFocusFirst = false,
  wide = false,
}: CodeBoxesInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  const focusFirst = useEffectEvent(() => {
    if (autoFocusFirst && !disabled && (invalid || value === '')) refs.current[0]?.focus();
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: roda quando a caixa libera ou recusa.
  useEffect(() => focusFirst(), [disabled, invalid]);

  const chars = value.padEnd(length, ' ').slice(0, length).split('');

  const clean = (raw: string) =>
    raw
      .toUpperCase()
      .replace(prefix ? new RegExp(`^${prefix}:`) : '', '')
      .split('')
      .filter((char) => alphabet.includes(char))
      .join('');

  const update = (next: string, focusIndex: number) => {
    const trimmed = next.slice(0, length);
    onChange(trimmed);
    refs.current[Math.min(focusIndex, length - 1)]?.focus();
    if (trimmed.length === length) onComplete?.(trimmed);
  };

  const typeAt = (index: number, raw: string) => {
    const cleaned = clean(raw);
    // O teclado do celular oferece o código recebido e escreve todos os números numa caixa só.
    if (cleaned.length > 2) return update(cleaned, cleaned.length);
    const typed = cleaned.slice(-1);
    if (!typed) return;
    if (invalid) return update(typed, 1);
    const current = value.slice(0, index);
    update(`${current}${typed}${value.slice(index + 1)}`.trimEnd(), index + 1);
  };

  const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && invalid) {
      event.preventDefault();
      update('', 0);
    } else if (event.key === 'Backspace' && !chars[index]?.trim() && index > 0) {
      event.preventDefault();
      update(value.slice(0, index - 1), index - 1);
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = clean(event.clipboardData.getData('text'));
    if (pasted) update(pasted, pasted.length);
  };

  return (
    <fieldset className="space-y-2 min-w-0 w-full" disabled={disabled}>
      <legend className="text-meta font-semibold text-ink-muted">{label}</legend>
      <div className="flex items-center gap-1 sm:gap-2">
        {prefix && (
          <span
            className="font-display text-body font-bold text-ink-muted shrink-0"
            aria-hidden="true"
          >
            {prefix}:
          </span>
        )}
        {chars.map((char, index) => (
          <input
            key={index}
            ref={(element) => {
              refs.current[index] = element;
            }}
            value={char.trim()}
            onChange={(event) => typeAt(index, event.target.value)}
            onKeyDown={(event) => onKeyDown(index, event)}
            onPaste={onPaste}
            inputMode={inputMode}
            autoCapitalize="characters"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            autoCorrect="off"
            spellCheck={false}
            aria-label={boxLabel(index)}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={cn(
              // Caixas dividem a largura: 8 caixas cabem no celular de 360 px sem rolar para o lado.
              'flex-1 min-w-0 h-12 rounded-control bg-surface border text-center font-display text-title font-bold text-ink uppercase tabular-nums',
              'focus-visible:ring-2 focus-visible:ring-teal-400/50 outline-none',
              wide ? 'max-w-16' : 'max-w-11',
              invalid ? 'border-danger' : 'border-line focus:border-accent-line'
            )}
          />
        ))}
      </div>
    </fieldset>
  );
}
