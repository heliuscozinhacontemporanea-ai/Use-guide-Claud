import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Compass, LayoutGrid } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { FilterPills, scrollLeftToShow } from './FilterPills';

describe('FilterPills', () => {
  it('marca a escolhida e avisa a troca', () => {
    const onChange = vi.fn();
    render(
      <FilterPills
        label="Tipo"
        value="a"
        onChange={onChange}
        options={[
          { value: 'a', label: 'Todas' },
          { value: 'b', label: 'Passeios' },
        ]}
      />
    );
    expect(screen.getByRole('group', { name: 'Tipo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Todas' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Passeios' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('ao trocar, a fileira rola até a nova escolhida, e não até a primeira', () => {
    const at: Record<string, number> = { Todas: 16, Eventos: 480 };
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (
      this: HTMLElement
    ) {
      return at[this.textContent ?? ''] ?? 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100);
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300);
    const options = [
      { value: 'a', label: 'Todas' },
      { value: 'b', label: 'Eventos' },
    ];
    const pills = (value: string) => (
      <FilterPills label="Tipo" value={value} onChange={vi.fn()} options={options} />
    );
    const { rerender } = render(pills('a'));
    rerender(pills('b'));
    expect(screen.getByRole('group').scrollLeft).toBe(480 + 100 + 16 - 300);
    vi.restoreAllMocks();
  });

  it('com ícone, a de fora da escolha mostra só o ícone e o nome fica para o leitor de tela (D43)', () => {
    render(
      <FilterPills
        label="Tipo"
        value="a"
        onChange={vi.fn()}
        options={[
          { value: 'a', label: 'Todas', icon: LayoutGrid },
          { value: 'b', label: 'Passeios', icon: Compass },
        ]}
      />
    );
    const chosen = screen.getByRole('button', { name: 'Todas' });
    const other = screen.getByRole('button', { name: 'Passeios' });
    expect(chosen).toHaveClass('bg-ink', 'text-app');
    expect(screen.getByText('Todas')).not.toHaveClass('sr-only');
    expect(screen.getByText('Passeios')).toHaveClass('sr-only');
    expect(other).toHaveAttribute('aria-label', 'Passeios');
    expect(chosen).not.toHaveAttribute('aria-label');
    expect(other).toHaveAttribute('title', 'Passeios');
    expect(other).toHaveAttribute('aria-pressed', 'false');
  });

  it('ao trocar, a nova escolhida mostra o nome e o da anterior sai, ficando só para o leitor de tela', async () => {
    const options = [
      { value: 'a', label: 'Todas', icon: LayoutGrid },
      { value: 'b', label: 'Passeios', icon: Compass },
    ];
    const { rerender } = render(
      <FilterPills label="Tipo" value="a" onChange={vi.fn()} options={options} />
    );
    rerender(<FilterPills label="Tipo" value="b" onChange={vi.fn()} options={options} />);
    expect(screen.getByText('Passeios')).not.toHaveClass('sr-only');
    expect(screen.getByRole('button', { name: 'Passeios' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: 'Todas' })).toHaveAttribute('aria-label', 'Todas');
    // O nome visível da anterior esmaece antes de sair; depois sobra só o do leitor de tela.
    await waitFor(() => expect(screen.getAllByText('Todas')).toHaveLength(1));
    expect(screen.getByText('Todas')).toHaveClass('sr-only');
  });

  it('sem ícone, todas mostram o nome e a escolhida fica invertida (busca por destino)', () => {
    render(
      <FilterPills
        label="Destino"
        value="jeri"
        onChange={vi.fn()}
        options={[
          { value: 'all', label: 'Todos' },
          { value: 'jeri', label: 'Jericoacoara' },
        ]}
      />
    );
    expect(screen.getByText('Todos')).not.toHaveClass('sr-only');
    expect(screen.getByRole('button', { name: 'Jericoacoara' })).toHaveClass('bg-ink', 'text-app');
    expect(screen.getByRole('button', { name: 'Todos' })).not.toHaveAttribute('title');
  });

  it('a escolhida aparece rolando só a fileira, nunca a página (P23)', () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { rerender } = render(
      <FilterPills
        label="Tipo"
        value="a"
        onChange={vi.fn()}
        options={[
          { value: 'a', label: 'Todas' },
          { value: 'b', label: 'Passeios' },
        ]}
      />
    );
    rerender(
      <FilterPills
        label="Tipo"
        value="b"
        onChange={vi.fn()}
        options={[
          { value: 'a', label: 'Todas' },
          { value: 'b', label: 'Passeios' },
        ]}
      />
    );
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('rolagem da fileira: a menor que deixa a pílula inteira à vista, com a margem', () => {
    const row = { scrollLeft: 0, clientWidth: 288 } as HTMLElement;
    const pill = (offsetLeft: number, offsetWidth = 52) =>
      ({ offsetLeft, offsetWidth }) as HTMLElement;
    expect(scrollLeftToShow(row, pill(16))).toBe(0);
    expect(scrollLeftToShow(row, pill(260))).toBe(260 + 52 + 16 - 288);
    expect(scrollLeftToShow({ scrollLeft: 100, clientWidth: 288 } as HTMLElement, pill(60))).toBe(
      44
    );
  });
});
