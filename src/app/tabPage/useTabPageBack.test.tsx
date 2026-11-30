import { act, fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { useTabPageBack } from './useTabPageBack';

function Probe() {
  const { target, goBack } = useTabPageBack('/');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <div>
      <span data-testid="where">{pathname}</span>
      <span data-testid="target">{`${target.pathname}|${target.viaHistory}`}</span>
      <button type="button" onClick={() => navigate('/destinos/prea')}>
        abrir
      </button>
      <button type="button" onClick={goBack}>
        voltar
      </button>
    </div>
  );
}

describe('useTabPageBack (P19)', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('aberta pelo app: volta pelo histórico para a tela de onde veio', async () => {
    window.history.replaceState(null, '', '/destinos');
    render(
      <BrowserRouter>
        <Probe />
      </BrowserRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'abrir' }));
    expect(screen.getByTestId('target').textContent).toBe('/destinos|true');
    const length = window.history.length;
    fireEvent.click(screen.getByRole('button', { name: 'voltar' }));
    await act(async () => {
      await new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
    });
    expect(screen.getByTestId('where').textContent).toBe('/destinos');
    expect(window.history.length).toBe(length);
  });

  it('aberta por link: vai para a raiz da aba sem criar entrada no histórico', () => {
    window.history.replaceState(null, '', '/destinos/prea');
    render(
      <BrowserRouter>
        <Probe />
      </BrowserRouter>
    );
    expect(screen.getByTestId('target').textContent).toBe('/|false');
    const length = window.history.length;
    fireEvent.click(screen.getByRole('button', { name: 'voltar' }));
    expect(screen.getByTestId('where').textContent).toBe('/');
    expect(window.history.length).toBe(length);
  });
});
