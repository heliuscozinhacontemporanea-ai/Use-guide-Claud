import { fireEvent, render, screen } from '@testing-library/react';
import { Handshake } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { MenuRow } from './MenuRow';

describe('MenuRow', () => {
  it('toque ou foco avisam antes do clique, para a tela começar a carregar (P12, D40)', () => {
    const onIntent = vi.fn();
    const onClick = vi.fn();
    render(
      <ul>
        <MenuRow icon={Handshake} label="Meu painel" onClick={onClick} onIntent={onIntent} />
      </ul>
    );
    const row = screen.getByRole('button', { name: 'Meu painel' });
    fireEvent.pointerDown(row);
    fireEvent.focus(row);
    expect(onIntent).toHaveBeenCalledTimes(2);
    fireEvent.click(row);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
