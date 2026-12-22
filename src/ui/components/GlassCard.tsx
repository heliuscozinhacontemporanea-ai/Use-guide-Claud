import type { ComponentProps } from 'react';
import { cn } from '../../shared/utils/cn';

/** Cartão sólido elevado do design system (DESIGN.md §5.1); o nome é histórico. */
export function GlassCard({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('glassmorphism rounded-card overflow-hidden', className)} {...props} />;
}
