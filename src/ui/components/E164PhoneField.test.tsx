import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { E164PhoneField } from './E164PhoneField';

function Harness({ value, onChange }: { value?: string; onChange?: (phone?: string) => void }) {
  const [phone, setPhone] = useState(value);
  return (
    <>
      <label htmlFor="phone">Telefone</label>
      <E164PhoneField
        id="phone"
        value={phone}
        onChange={(e164) => {
          setPhone(e164);
          onChange?.(e164);
        }}
      />
      <button type="button" onClick={() => setPhone('+351912345678')}>
        Carregar
      </button>
    </>
  );
}

describe('E164PhoneField (B109)', () => {
  it('abre o número salvo com a máscara e entrega E.164 ao mudar', () => {
    const onChange = vi.fn();
    render(<Harness value="+5588999990000" onChange={onChange} />);
    const input = screen.getByLabelText('Telefone');
    expect(input).toHaveValue('(88) 99999-0000');
    fireEvent.change(input, { target: { value: '85988887777' } });
    expect(onChange).toHaveBeenLastCalledWith('+5585988887777');
  });

  it('número pela metade sai vazio, sem apagar o que a pessoa digitou', () => {
    const onChange = vi.fn();
    render(<Harness value="+5588999990000" onChange={onChange} />);
    const input = screen.getByLabelText('Telefone');
    fireEvent.change(input, { target: { value: '88' } });
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    expect(input).toHaveValue('88');
  });

  it('acompanha o valor que chega depois, como o perfil que terminou de carregar', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Carregar' }));
    expect(screen.getByLabelText('Telefone')).toHaveValue('912345678');
    expect(screen.getByDisplayValue('+351')).toBeInTheDocument();
  });

  it('valor fora do E.164 abre vazio', () => {
    render(<Harness value="+55 (88) 99999-0000" />);
    expect(screen.getByLabelText('Telefone')).toHaveValue('');
  });
});
