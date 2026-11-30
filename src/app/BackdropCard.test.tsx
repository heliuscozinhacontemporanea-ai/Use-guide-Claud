import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BackdropCard } from './BackdropCard';

describe('BackdropCard', () => {
  it('isola as camadas: o véu do fundo nunca passa por cima da folha, nem com "reduzir movimento"', () => {
    render(
      <BackdropCard>
        <p>app</p>
      </BackdropCard>
    );
    // Sem transformação (reduzir movimento), só o `isolate` prende o véu (z-index de popover) no cartão.
    expect(screen.getByText('app').parentElement).toHaveClass('isolate');
  });
});
