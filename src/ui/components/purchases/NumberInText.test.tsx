import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NumberInText } from './NumberInText';

describe('NumberInText', () => {
  it('mantém a frase igual e o número inteiro num pedaço só', () => {
    const { container } = render(
      <NumberInText>Protocolo AT-5HQ9-W2RD, sobre o ingresso UG-7K4M-9XWR-2.</NumberInText>
    );
    expect(container.textContent).toBe('Protocolo AT-5HQ9-W2RD, sobre o ingresso UG-7K4M-9XWR-2.');
    expect([...container.querySelectorAll('span')].map((span) => span.textContent)).toEqual([
      'AT-5HQ9-W2RD',
      'UG-7K4M-9XWR-2',
    ]);
  });

  it('texto sem número passa sem mudar', () => {
    const { container } = render(<NumberInText>Forró na Duna</NumberInText>);
    expect(container.innerHTML).toBe('Forró na Duna');
  });
});
