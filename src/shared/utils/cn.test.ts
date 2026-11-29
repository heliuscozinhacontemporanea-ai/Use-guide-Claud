import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('tamanho da escala de texto e cor convivem (DESIGN.md P3)', () => {
    expect(cn('text-caption font-medium', 'text-success')).toBe(
      'text-caption font-medium text-success'
    );
    expect(cn('text-meta text-ink', 'text-ink-muted')).toBe('text-meta text-ink-muted');
  });

  it('dois tamanhos: vale o último', () => {
    expect(cn('text-caption', 'text-title')).toBe('text-title');
  });
});
