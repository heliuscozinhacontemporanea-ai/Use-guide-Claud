import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { PurchaseHistoryView } from './PurchaseHistoryView';
import type { PurchaseEntry, PurchaseResume } from './purchaseEntry';

const entry = (over: Partial<PurchaseEntry> = {}): PurchaseEntry => ({
  key: 'ticket:o1',
  section: 'pending',
  icon: null,
  title: 'Luau na Duna',
  code: 'UG-7K4M-9XWR',
  purchasedAt: '2026-12-24T12:00:00.000Z',
  serviceLine: 'Evento em 3 de jan.',
  amountMinor: 15_000,
  struck: false,
  status: { tone: 'warn', text: 'Pagamento não concluído' },
  ...over,
});
const onContinue = vi.fn();
const resume = (over: Partial<PurchaseResume> = {}): PurchaseResume => ({
  copy: 'tickets',
  when: 'Dom., 3 de jan. · 19:00 · 2 ingressos',
  state: 'open',
  onContinue,
  ...over,
});
const show = (entries: PurchaseEntry[], start: PurchaseEntry['section'] | null = 'pending') => {
  const onOpen = vi.fn();
  render(
    <PurchaseHistoryView
      entries={entries}
      loading={false}
      error={null}
      onRetry={vi.fn()}
      onOpen={onOpen}
      start={start}
    />
  );
  return onOpen;
};

describe('Compras: continuar a compra (D56)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('pt-BR');
  });

  it('com lugar: diz que nada foi cobrado e continua com um toque', () => {
    const onOpen = show([entry({ resume: resume() })]);
    expect(screen.getByRole('button', { name: 'Pendentes (1)' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByText('Dom., 3 de jan. · 19:00 · 2 ingressos')).toBeTruthy();
    expect(screen.getByText('O tempo para pagar acabou e nada foi cobrado.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar a compra' }));
    expect(onContinue).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Luau na Duna/ }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('sem lugar: diz o motivo e leva aos outros horários ou ingressos', () => {
    show([
      entry({ resume: resume({ state: 'soldOut' }) }),
      entry({ key: 'booking:b1', resume: resume({ copy: 'booking', state: 'tooFew' }) }),
    ]);
    expect(screen.getByText('Estes ingressos esgotaram.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ver outros ingressos' })).toBeTruthy();
    expect(screen.getByText('Este horário não tem mais lugar para todos.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ver outros horários' }));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('enquanto confere, não oferece botão', () => {
    show([entry({ resume: resume({ state: 'checking' }) })]);
    expect(screen.getByText('Conferindo se ainda há lugar…')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Continuar a compra' })).toBeNull();
  });

  it('o reembolso que espera a chave Pix vem antes de tudo, mesmo sendo mais antigo', () => {
    show([
      entry({ resume: resume() }),
      entry({ key: 'ticket:o2', title: 'Forró' }),
      entry({
        key: 'ticket:o3',
        title: 'Cinema na praia',
        purchasedAt: '2026-11-02T12:00:00.000Z',
        needsAction: true,
        status: { tone: 'warn', text: 'Informe a chave Pix' },
      }),
    ]);
    const titles = screen.getAllByText(/^(Luau na Duna|Forró|Cinema na praia)$/);
    expect(titles.map((title) => title.textContent)).toEqual([
      'Cinema na praia',
      'Luau na Duna',
      'Forró',
    ]);
    expect(screen.queryByText('Novembro de 2026')).toBeNull();
  });

  it('as outras pendentes seguem na lista, e sem `start` a tela abre em Finalizadas', () => {
    show([entry({ resume: resume() }), entry({ key: 'ticket:o2', title: 'Forró' })], null);
    expect(screen.queryByText('Forró')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Pendentes (2)' }));
    expect(screen.getByText('Forró')).toBeTruthy();
    expect(screen.getByText('Dezembro de 2026')).toBeTruthy();
  });
});
