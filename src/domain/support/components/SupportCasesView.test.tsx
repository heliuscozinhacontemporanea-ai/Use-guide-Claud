import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import {
  StackSubPageProvider,
  StackSubPageSlot,
  useStackSubPageHost,
} from '../../../ui/layouts/stack/StackSubPage';
import type { SupportCaseApiPort } from '../ports/supportCaseApiPort';
import type { SupportCase } from '../types/supportCase';
import { SupportCasesView } from './SupportCasesView';

const api = vi.hoisted(() => ({
  diagnose: vi.fn(),
  open: vi.fn(),
  list: vi.fn(),
  conversation: vi.fn(),
  write: vi.fn(),
  returnTicket: vi.fn(),
}));
vi.mock('../factory', () => ({ getSupportCaseApi: () => api satisfies SupportCaseApiPort }));

const CASE: SupportCase = {
  id: 'c1',
  code: 'AT-5HQ9-W2RD',
  topic: 'ticket_missing',
  role: 'requester',
  progress: 'answered',
  createdAt: '2026-12-07T17:02:00.000Z',
  updatedAt: '2026-12-07T17:09:00.000Z',
  subject: {
    type: 'ticket_order',
    id: 'o1',
    code: 'UG-7K4M-9XWR',
    title: 'Festa do Branco',
    startsAt: null,
    timeZone: null,
    city: null,
  },
  cause: null,
  returnRequest: null,
  reopenUntil: null,
  canWrite: true,
};

/** A folha em pilha do Perfil, com o aviso abrindo direto a conversa em `sub`. */
function Sheet({ sub, onOpen }: { sub: string | null; onOpen: (id: string) => void }) {
  const host = useStackSubPageHost({ id: sub, renderedId: sub, open: onOpen, close: vi.fn() });
  return (
    <StackSubPageProvider value={host}>
      <SupportCasesView />
      <StackSubPageSlot fallback={null} />
    </StackSubPageProvider>
  );
}

describe('Seus atendimentos (D54)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    await i18n.changeLanguage('pt-BR');
  });

  it('vazio, falha com nova tentativa e a lista com a compra de cada um', async () => {
    api.list.mockResolvedValueOnce([]);
    const { unmount } = render(<Sheet sub={null} onOpen={vi.fn()} />);
    expect(await screen.findByText(i18n.t('supportCases.empty'))).toBeTruthy();
    unmount();

    api.list.mockRejectedValueOnce(new Error('sem conexão')).mockResolvedValueOnce([
      CASE,
      {
        ...CASE,
        id: 'c2',
        code: 'AT-4CVH-6P2F',
        role: 'receiver',
        returnRequest: { dueAt: '2026-12-08T17:09:00.000Z', open: true },
      },
    ]);
    const onOpen = vi.fn();
    render(<Sheet sub={null} onOpen={onOpen} />);
    fireEvent.click(await screen.findByRole('button', { name: i18n.t('common.retry') }));
    const row = await screen.findByRole('button', {
      name: /Ingresso não aparece.*Festa do Branco.*AT-5HQ9-W2RD/,
    });
    // Quem recebeu o pedido de devolução vê do que se trata, e não o assunto de quem comprou.
    expect(
      screen.getByRole('button', {
        name: new RegExp(`${i18n.t('supportCases.giveBack.title')}.*AT-4CVH-6P2F`),
      })
    ).toBeTruthy();
    fireEvent.click(row);
    expect(onOpen).toHaveBeenCalledWith('c1');
  });

  it('o aviso abre direto a conversa', async () => {
    api.list.mockResolvedValue([CASE]);
    api.conversation.mockResolvedValue({
      ...CASE,
      messages: [
        { id: 'm1', from: 'team', teamName: 'Caio', text: 'Oi! Veja…', at: CASE.updatedAt },
      ],
    });
    render(<Sheet sub="c1" onOpen={vi.fn()} />);
    expect(await screen.findByText('Oi! Veja…')).toBeTruthy();
    expect(api.conversation).toHaveBeenCalledWith('c1');
  });
});
