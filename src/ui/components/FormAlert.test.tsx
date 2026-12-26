import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormAlert } from './FormAlert';

describe('FormAlert', () => {
  const original = Element.prototype.scrollIntoView;
  afterEach(() => {
    Element.prototype.scrollIntoView = original;
  });

  it('leva a página até o erro a cada tentativa que falha', () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { rerender } = render(<FormAlert message={null} />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(scroll).not.toHaveBeenCalled();
    rerender(<FormAlert message="Preço baixo demais" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Preço baixo demais');
    rerender(<FormAlert message={null} />);
    rerender(<FormAlert message="Preço baixo demais" />);
    expect(scroll).toHaveBeenCalledTimes(2);
  });
});
