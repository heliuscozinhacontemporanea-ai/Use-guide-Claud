import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { SearchInput } from './SearchInput';

function Field({ autoFocusOnOpen }: { autoFocusOnOpen?: boolean }) {
  const [value, setValue] = useState('');
  return (
    <SearchInput
      value={value}
      onChange={setValue}
      label="Buscar"
      placeholder="Número da compra"
      clearLabel="Limpar"
      autoFocusOnOpen={autoFocusOnOpen}
    />
  );
}

describe('SearchInput', () => {
  it('limpar só aparece com texto, apaga e devolve o foco ao campo', () => {
    render(<Field />);
    const field = screen.getByRole('searchbox', { name: 'Buscar' });
    expect(screen.queryByRole('button', { name: 'Limpar' })).not.toBeInTheDocument();
    fireEvent.change(field, { target: { value: '7k4m' } });
    fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
    expect(field).toHaveValue('');
    expect(field).toHaveFocus();
  });

  it('"Buscar" do teclado esconde o teclado', () => {
    render(<Field />);
    const field = screen.getByRole('searchbox');
    field.focus();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(field).not.toHaveFocus();
  });

  it('só pede o foco ao abrir quando a folha é a própria busca', () => {
    const { rerender } = render(<Field />);
    expect(screen.getByRole('searchbox')).not.toHaveAttribute('data-autofocus');
    rerender(<Field autoFocusOnOpen />);
    expect(screen.getByRole('searchbox')).toHaveAttribute('data-autofocus');
  });
});
