import { fireEvent, render, screen } from '@testing-library/react';
import { KeyRound } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { CardRow, CardRowIcon } from './CardRow';

describe('CardRow', () => {
  it('sem onClick, é só leitura', () => {
    render(
      <ul>
        <CardRow leading={<CardRowIcon icon={KeyRound} done />} title="Termo" sub="versão 1" />
      </ul>
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('versão 1')).toBeInTheDocument();
  });

  it('com onClick, a linha inteira é o botão, com o título e a linha de apoio no nome', () => {
    const onClick = vi.fn();
    render(
      <ul>
        <CardRow title="Meus papéis" sub="Atendimento 1" aside={<span>1</span>} onClick={onClick} />
      </ul>
    );
    fireEvent.click(screen.getByRole('button', { name: /Meus papéis.*Atendimento 1/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
