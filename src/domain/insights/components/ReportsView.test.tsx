import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { GuideItem } from '../../guide';
import { ReportsView } from './ReportsView';

vi.mock('./reports/EntityReport', () => ({
  EntityReport: ({ entity, pendingTotal }: { entity: { id: string }; pendingTotal?: number }) => (
    <p>{`relatório ${entity.id} (${pendingTotal ?? 0})`}</p>
  ),
}));

const item = (id: string, name: string) => ({ id, name }) as GuideItem;

describe('ReportsView', () => {
  beforeEach(() => i18n.changeLanguage('pt-BR'));
  afterEach(() => vi.clearAllMocks());

  it('com vários itens, tocar num deles abre a página dele', () => {
    const onOpenItem = vi.fn();
    render(
      <ReportsView
        items={[item('p1', 'Pousada')]}
        events={[item('e1', 'Luau')]}
        onOpenItem={onOpenItem}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Luau/ }));
    expect(onOpenItem).toHaveBeenCalledWith(expect.objectContaining({ id: 'e1', name: 'Luau' }));
    expect(screen.queryByText(/^relatório /)).toBeNull();
  });

  it('na página do item não há outro voltar nem o nome repetido da barra', () => {
    render(
      <ReportsView
        items={[item('p1', 'Pousada')]}
        events={[item('e1', 'Luau')]}
        unansweredByItem={{ e1: 2 }}
        itemId="e1"
        onOpenItem={vi.fn()}
      />
    );
    expect(screen.getByText('relatório e1 (2)')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('com um item só, o relatório abre direto com o nome dele', () => {
    render(<ReportsView items={[item('p1', 'Pousada')]} events={[]} onOpenItem={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Pousada' })).toBeTruthy();
    expect(screen.getByText('relatório p1 (0)')).toBeTruthy();
  });

  it('sem itens, diz que ainda não há dados', () => {
    render(<ReportsView items={[]} events={[]} onOpenItem={vi.fn()} />);
    expect(screen.getByText(i18n.t('insights.reports.empty'))).toBeTruthy();
  });
});
