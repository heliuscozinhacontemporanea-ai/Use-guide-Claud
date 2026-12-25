import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RadioCardGroup } from './RadioCardGroup';

describe('RadioCardGroup', () => {
  it('é um grupo de escolha única, e o preço faz parte do nome da opção', () => {
    const onChange = vi.fn();
    render(
      <RadioCardGroup
        name="plan"
        legend="Período"
        value="monthly"
        onChange={onChange}
        options={[
          { value: 'monthly', title: 'Mensal', aside: 'R$ 49,90' },
          { value: 'annual', title: 'Anual', aside: 'R$ 478,80', asideHint: 'R$ 39,90/mês' },
        ]}
      />
    );
    expect(screen.getByRole('group', { name: 'Período' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Mensal\s*R\$ 49,90/ })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: /Anual.*39,90/ }));
    expect(onChange).toHaveBeenCalledWith('annual');
  });
});
