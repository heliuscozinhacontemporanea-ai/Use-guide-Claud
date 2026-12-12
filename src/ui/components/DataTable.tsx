import type { ReactNode } from 'react';
import { cn } from '../../shared/utils/cn';

export interface DataColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Tom do texto da célula (ex.: situação "ativa" em verde). */
  tone?: (row: T) => 'success' | 'warn' | 'danger' | undefined;
  /** Valor curto que não quebra (hora, nome, aparelho); as colunas longas dividem o resto. */
  nowrap?: boolean;
}

const TONE = { success: 'text-success', warn: 'text-warn', danger: 'text-danger' } as const;

/**
 * Lista densa no computador (DESIGN.md §12, PC4, PC5): colunas fixas, uma linha por registro. Com
 * `onOpen`, a primeira célula é o botão que abre o detalhe (teclado e leitor de tela), e a linha
 * inteira responde ao clique.
 */
export function DataTable<T>({
  label,
  columns,
  rows,
  rowKey,
  onOpen,
  selectedKey,
}: {
  label: string;
  columns: ReadonlyArray<DataColumn<T>>;
  rows: readonly T[];
  rowKey: (row: T) => string;
  onOpen?: (row: T) => void;
  selectedKey?: string | null;
}) {
  return (
    <div className="overflow-x-auto rounded-card border border-line bg-surface">
      <table aria-label={label} className="w-full border-collapse text-left text-control">
        <thead>
          <tr className="border-b border-line">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className="px-4 py-3 text-meta font-semibold whitespace-nowrap text-ink-muted"
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => {
            const key = rowKey(row);
            return (
              // O teclado usa o botão da primeira célula; o clique na linha é atalho do mouse.
              <tr
                key={key}
                aria-current={selectedKey === key ? 'true' : undefined}
                onClick={onOpen ? () => onOpen(row) : undefined}
                className={cn(
                  onOpen && 'cursor-pointer hover:bg-accent-soft',
                  selectedKey === key && 'bg-accent-soft'
                )}
              >
                {columns.map((column, index) => {
                  const tone = column.tone?.(row);
                  const content = column.cell(row);
                  return (
                    <td
                      key={column.key}
                      className={cn(
                        'px-4 py-3 align-top text-ink',
                        column.nowrap && 'whitespace-nowrap',
                        tone && TONE[tone]
                      )}
                    >
                      {index === 0 && onOpen ? (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            onOpen(row);
                          }}
                          className="min-h-11 -my-3 rounded-control py-3 text-left font-semibold break-words focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
                        >
                          {content}
                        </button>
                      ) : (
                        content
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
