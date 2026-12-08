import { cn } from '../../shared/utils/cn';

/**
 * Avatar com a inicial de um nome, quadrado arredondado (DESIGN.md §5.2): `rounded-control` até 48 px
 * e `rounded-card` de 56 px. Decorativo: o nome está sempre ao lado.
 */
export function LetterAvatar({ name, size = 'md' }: { name: string | null; size?: 'md' | 'lg' }) {
  const letter = (name ?? '').trim().charAt(0).toLocaleUpperCase() || '?';
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center border border-line bg-app font-display font-bold text-ink',
        size === 'lg' ? 'h-14 w-14 rounded-card text-heading' : 'h-9 w-9 rounded-control text-body'
      )}
    >
      {letter}
    </span>
  );
}
