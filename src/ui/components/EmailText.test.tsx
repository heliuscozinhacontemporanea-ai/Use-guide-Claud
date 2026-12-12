import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmailText } from './EmailText';

describe('EmailText (P17)', () => {
  it('pode quebrar antes do "@", e o texto copiado é o e-mail inteiro', () => {
    const { container } = render(
      <p>
        <EmailText email="rui.costa@useguide.test" />
      </p>
    );
    expect(container.textContent).toBe('rui.costa@useguide.test');
    expect(container.querySelector('wbr')?.nextSibling?.textContent).toBe('@useguide.test');
  });

  it('sem "@" no meio, mostra como veio', () => {
    const { container } = render(
      <p>
        <EmailText email="@sem-nome" />
      </p>
    );
    expect(container.querySelector('wbr')).toBeNull();
    expect(container.textContent).toBe('@sem-nome');
  });
});
