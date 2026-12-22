import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../shared/i18n';
import { ErrorBoundary } from './ErrorBoundary';

function Broken(): never {
  throw new Error('falha com ana@example.com');
}

describe('ErrorBoundary', () => {
  afterEach(() => vi.restoreAllMocks());

  it('explica no idioma da pessoa, oferece recarregar e não registra a mensagem do erro', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await i18n.changeLanguage('en');
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>
    );
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy();
    const own = log.mock.calls.filter(([first]) => String(first).startsWith('[ErrorBoundary]'));
    expect(own).toHaveLength(1);
    expect(JSON.stringify(own)).not.toContain('ana@example.com');
  });
});
