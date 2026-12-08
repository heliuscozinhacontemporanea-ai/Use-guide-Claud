import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { type DataColumn, DataTable } from './DataTable';

interface Person {
  id: string;
  name: string;
  status: string;
}

const COLUMNS: DataColumn<Person>[] = [
  { key: 'name', header: 'Pessoa', cell: (row) => row.name },
  {
    key: 'status',
    header: 'Situação',
    cell: (row) => row.status,
    tone: (row) => (row.status === 'ativa' ? 'success' : 'warn'),
    nowrap: true,
  },
];
const ROWS: Person[] = [
  { id: 'lia', name: 'Lia S.', status: 'ativa' },
  { id: 'rui', name: 'Rui P.', status: 'primeiro acesso' },
];

describe('DataTable (PC4, PC5)', () => {
  it('cabeçalhos de coluna e uma linha por registro, com o tom da célula', () => {
    render(<DataTable label="Pessoas" columns={COLUMNS} rows={ROWS} rowKey={(row) => row.id} />);
    const table = screen.getByRole('table', { name: 'Pessoas' });
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Pessoa',
      'Situação',
    ]);
    expect(table.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(screen.getByText('ativa')).toHaveClass('text-success');
    expect(screen.getByText('primeiro acesso')).toHaveClass('text-warn', 'whitespace-nowrap');
    expect(screen.getByText('Rui P.')).not.toHaveClass('whitespace-nowrap');
  });

  it('com onOpen, a primeira célula é o botão (teclado) e a linha marca a escolhida', () => {
    const onOpen = vi.fn();
    render(
      <DataTable
        label="Pessoas"
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(row) => row.id}
        onOpen={onOpen}
        selectedKey="rui"
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Lia S.' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith(ROWS[0]);
    fireEvent.click(screen.getByText('primeiro acesso'));
    expect(onOpen).toHaveBeenLastCalledWith(ROWS[1]);
    expect(screen.getByText('primeiro acesso').closest('tr')).toHaveAttribute(
      'aria-current',
      'true'
    );
  });
});
