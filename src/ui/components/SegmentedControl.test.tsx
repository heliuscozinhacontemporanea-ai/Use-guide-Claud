import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedControl } from './SegmentedControl';

const OPTIONS = [
  { value: 'active', label: 'Ativas · 2' },
  { value: 'onboarding', label: 'Primeiro acesso · 0' },
  { value: 'offboarded', label: 'Desligadas' },
] as const;

describe('SegmentedControl (D17, P17)', () => {
  it('a aba de agora fica marcada, e tocar outra avisa a troca', () => {
    const onChange = vi.fn();
    render(
      <SegmentedControl label="Pessoas" options={[...OPTIONS]} value="active" onChange={onChange} />
    );
    expect(screen.getByRole('group', { name: 'Pessoas' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ativas · 2' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Desligadas' }));
    expect(onChange).toHaveBeenCalledWith('offboarded');
  });

  // O jsdom não calcula layout: a prova de que nada corta (320 px e letra a 200%) é a captura.
  it('sem espaço, as abas descem de fileira em vez de cortar', () => {
    render(
      <SegmentedControl label="Pessoas" options={[...OPTIONS]} value="active" onChange={vi.fn()} />
    );
    const group = screen.getByRole('group', { name: 'Pessoas' });
    expect(group).toHaveClass('flex-wrap');
    expect(group.parentElement).toHaveClass('@container');
    for (const button of screen.getAllByRole('button')) expect(button).not.toHaveClass('min-w-0');
  });
});
