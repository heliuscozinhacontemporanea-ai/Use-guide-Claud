import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KeyValueList } from './KeyValueList';
import { LetterAvatar } from './LetterAvatar';

describe('KeyValueList', () => {
  it('pares de rótulo e valor numa lista de definição, com o tom do valor', () => {
    render(
      <KeyValueList
        label="Ficha"
        items={[
          { key: 'status', label: 'Situação', value: 'ativa', tone: 'success' },
          { key: 'terms', label: 'Termo', value: 'versão 1' },
        ]}
      />
    );
    const list = screen.getByLabelText('Ficha');
    expect(list.tagName).toBe('DL');
    expect(screen.getByText('Situação').tagName).toBe('DT');
    expect(screen.getByText('ativa')).toHaveClass('text-success');
    expect(screen.getByText('versão 1').tagName).toBe('DD');
  });
});

describe('LetterAvatar', () => {
  it('a inicial do nome, escondida do leitor de tela; sem nome, "?"', () => {
    const { container, rerender } = render(<LetterAvatar name="élisa" />);
    expect(container.firstChild).toHaveTextContent('É');
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    rerender(<LetterAvatar name={null} size="lg" />);
    expect(container.firstChild).toHaveTextContent('?');
    expect(container.firstChild).toHaveClass('h-14');
  });
});
