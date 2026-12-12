import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PushStack } from '../layouts/stack/PushStack';
import { createPageStack, type PageStack, usePageStack } from './pageStack';

describe('createPageStack', () => {
  afterEach(() => window.history.replaceState(null, ''));

  it('cada página aberta entra no histórico; o voltar do sistema fecha só a de cima', async () => {
    const stack = createPageStack<string>('painel');
    const { result } = renderHook(() => usePageStack(stack));
    act(() => stack.push('a'));
    act(() => stack.push('b'));
    expect(result.current).toEqual(['a', 'b']);

    act(() => window.history.back());
    await waitFor(() => expect(result.current).toEqual(['a']));
  });

  it('o `<` da página fecha pelo histórico, sem deixar entrada para trás', async () => {
    const stack = createPageStack<string>('painel');
    const { result } = renderHook(() => usePageStack(stack));
    act(() => stack.push('a'));
    act(() => stack.back());
    await waitFor(() => expect(result.current).toEqual([]));
    expect((window.history.state as { ugPages?: string[] } | null)?.ugPages ?? []).toEqual([]);
  });
});

describe('createPageStack · back(n)', () => {
  afterEach(() => window.history.replaceState(null, ''));

  it('fecha as páginas de cima de uma vez, pelo histórico (editor e seção depois de salvar)', async () => {
    const stack = createPageStack<string>('painel');
    const { result } = renderHook(() => usePageStack(stack));
    act(() => stack.push('lugar'));
    act(() => stack.push('editor'));
    act(() => stack.push('seção'));
    act(() => stack.back(2));
    await waitFor(() => expect(result.current).toEqual(['lugar']));
    expect((window.history.state as { ugPages?: string[] } | null)?.ugPages).toEqual(['painel#1']);
  });
});

describe('createPageStack · closeAll', () => {
  afterEach(() => window.history.replaceState(null, ''));

  it('resolve só depois que as entradas saem do histórico', async () => {
    const stack = createPageStack<string>('painel');
    const { result } = renderHook(() => usePageStack(stack));
    act(() => stack.push('a'));
    act(() => stack.push('b'));
    let closing: Promise<void> = Promise.resolve();
    act(() => {
      closing = stack.closeAll();
    });
    expect(result.current).toEqual([]);
    await closing;
    expect((window.history.state as { ugPages?: string[] } | null)?.ugPages ?? []).toEqual([]);
  });

  it('sem página aberta, resolve na hora', async () => {
    const stack = createPageStack<string>('painel');
    await expect(stack.closeAll()).resolves.toBeUndefined();
  });
});

describe('createPageStack · clear', () => {
  afterEach(() => window.history.replaceState(null, ''));

  it('fecha todas as páginas pelo histórico, de uma vez', async () => {
    const stack = createPageStack<string>('painel');
    const { result } = renderHook(() => usePageStack(stack));
    act(() => stack.push('a'));
    act(() => stack.push('b'));
    act(() => stack.clear());
    expect(result.current).toEqual([]);
    // As entradas saem do histórico depois (o `history.go` é assíncrono).
    await waitFor(() =>
      expect((window.history.state as { ugPages?: string[] } | null)?.ugPages ?? []).toEqual([])
    );
  });
});

describe('createPageStack · replace', () => {
  afterEach(() => window.history.replaceState(null, ''));

  it('troca a página de cima sem nova entrada no histórico; voltar leva à de baixo', async () => {
    const stack = createPageStack<string>('painel');
    const { result } = renderHook(() => usePageStack(stack));
    act(() => stack.push('lugar'));
    act(() => stack.push('editor'));
    act(() => stack.replace('horários'));
    expect(result.current).toEqual(['lugar', 'horários']);
    expect((window.history.state as { ugPages?: string[] } | null)?.ugPages).toEqual([
      'painel#1',
      'painel#2',
    ]);
    act(() => stack.back());
    await waitFor(() => expect(result.current).toEqual(['lugar']));
  });

  it('sem páginas abertas, não faz nada', () => {
    const stack = createPageStack<string>('painel');
    const { result } = renderHook(() => usePageStack(stack));
    act(() => stack.replace('horários'));
    expect(result.current).toEqual([]);
  });
});

/** Painel com as páginas por cima, como o do parceiro. */
function Panel({ stack }: { stack: PageStack<string> }) {
  const pages = usePageStack(stack);
  return (
    <PushStack
      backLabel="Voltar"
      onBack={stack.back}
      entries={[
        { key: 'raiz', navBar: false, bare: true, render: () => <p>início</p> },
        ...pages.map((page, index) => ({
          key: `${page}-${index}`,
          title: page,
          navBar: true,
          render: () => <p>{page}</p>,
        })),
      ]}
    />
  );
}

describe('createPageStack · < da barra (bug de 2026-11-30)', () => {
  afterEach(() => window.history.replaceState(null, ''));

  it('tocar no < da página volta só uma página, não ao início do painel', async () => {
    const stack = createPageStack<string>('painel');
    render(<Panel stack={stack} />);
    act(() => stack.push('Passeios'));
    act(() => stack.push('Oferta'));
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    await waitFor(() => expect(stack.getPages()).toEqual(['Passeios']));
  });
});
