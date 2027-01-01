import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CodeBoxesInput } from './CodeBoxesInput';

function Boxes({
  prefix,
  alphabet = '0123456789',
  inputMode,
  onComplete,
}: {
  prefix?: string;
  alphabet?: string;
  inputMode?: 'text' | 'numeric';
  onComplete?: (value: string) => void;
}) {
  const [value, setValue] = useState('');
  return (
    <CodeBoxesInput
      prefix={prefix}
      length={6}
      alphabet={alphabet}
      value={value}
      onChange={setValue}
      onComplete={onComplete}
      label="Código de 6 números"
      boxLabel={(index) => `Número ${index + 1} de 6`}
      inputMode={inputMode}
    />
  );
}

const box = (n: number) => screen.getByLabelText(`Número ${n} de 6`) as HTMLInputElement;

describe('CodeBoxesInput', () => {
  it('sem prefixo, não mostra o "PREFIXO:"; teclado numérico quando pedido', () => {
    const { container } = render(<Boxes inputMode="numeric" />);
    expect(container.textContent).not.toContain(':');
    expect(box(1)).toHaveAttribute('inputmode', 'numeric');
    expect(screen.getByRole('group', { name: 'Código de 6 números' })).toBeInTheDocument();
  });

  it('o padrão continua texto, para os códigos com letras', () => {
    render(<Boxes alphabet="ABC123" />);
    expect(box(1)).toHaveAttribute('inputmode', 'text');
  });

  it('digitar avança, recusa o que não é do alfabeto e completa na última caixa', () => {
    const onComplete = vi.fn();
    render(<Boxes onComplete={onComplete} />);
    fireEvent.change(box(1), { target: { value: 'a' } });
    expect(box(1).value).toBe('');
    fireEvent.change(box(1), { target: { value: '4' } });
    expect(box(1).value).toBe('4');
    expect(document.activeElement).toBe(box(2));
    for (const [index, digit] of ['2', '9', '1', '0', '7'].entries()) {
      fireEvent.change(box(index + 2), { target: { value: digit } });
    }
    expect(onComplete).toHaveBeenCalledWith('429107');
  });

  it('colar o código inteiro preenche todas as caixas; o prefixo colado junto sai', () => {
    const onComplete = vi.fn();
    render(<Boxes prefix="PASS" alphabet="0123456789" onComplete={onComplete} />);
    fireEvent.paste(box(1), { clipboardData: { getData: () => 'PASS:123456' } });
    expect([1, 2, 3, 4, 5, 6].map((n) => box(n).value).join('')).toBe('123456');
    expect(onComplete).toHaveBeenCalledWith('123456');
  });

  it('o código oferecido pelo teclado do celular chega inteiro numa caixa', () => {
    const onComplete = vi.fn();
    render(<Boxes onComplete={onComplete} />);
    expect(box(1)).toHaveAttribute('autocomplete', 'one-time-code');
    expect(box(2)).toHaveAttribute('autocomplete', 'off');
    fireEvent.change(box(1), { target: { value: '481902' } });
    expect(onComplete).toHaveBeenCalledWith('481902');
  });

  it('apagar numa caixa vazia volta para a anterior', () => {
    render(<Boxes />);
    fireEvent.change(box(1), { target: { value: '1' } });
    fireEvent.change(box(2), { target: { value: '2' } });
    fireEvent.keyDown(box(3), { key: 'Backspace' });
    expect(box(2).value).toBe('');
    expect(document.activeElement).toBe(box(2));
  });
});
