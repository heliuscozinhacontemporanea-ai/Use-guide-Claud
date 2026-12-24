import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { SupportConversation } from '../types/supportCase';
import { SupportCaseAction } from './SupportCaseAction';

const api = vi.hoisted(() => ({ conversation: vi.fn(), write: vi.fn() }));
vi.mock('../factory', () => ({ getSupportCaseApi: () => api }));

const CONVERSATION: SupportConversation = {
  id: 'c1',
  code: 'AT-5HQ9-W2RD',
  topic: 'dispute',
  role: 'requester',
  progress: 'received',
  createdAt: '2026-12-24T17:02:00.000Z',
  updatedAt: '2026-12-24T17:02:00.000Z',
  subject: {
    type: 'ticket_order',
    id: 'o1',
    code: 'UG-9PWC-5T4H',
    title: 'Forró na Duna',
    timeZone: 'America/Fortaleza',
    startsAt: null,
    city: null,
  },
  cause: null,
  returnRequest: null,
  reopenUntil: null,
  canWrite: true,
  messages: [],
};

describe('conversa de um atendimento que já existe (D56)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    api.conversation.mockResolvedValue(CONVERSATION);
    await i18n.changeLanguage('pt-BR');
  });

  it('só busca ao abrir, mostra o protocolo e fecha com Esc', async () => {
    render(<SupportCaseAction caseId="c1" label="Contar o que aconteceu" />);
    expect(api.conversation).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Contar o que aconteceu' }));
    expect(await screen.findByText('Forró na Duna')).toBeTruthy();
    expect(api.conversation).toHaveBeenCalledWith('c1');
    expect(screen.getByText(/AT-5HQ9-W2RD/)).toBeTruthy();
    expect(screen.getByText(/Conte o que aconteceu/)).toBeTruthy();
    expect(screen.queryByText(/Recebemos/)).toBeNull();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText('Forró na Duna')).toBeNull());
  });

  it('depois que o parceiro conta, a conversa confirma que recebeu', async () => {
    api.conversation.mockResolvedValue({
      ...CONVERSATION,
      messages: [
        {
          id: 'm1',
          from: 'person',
          teamName: null,
          text: 'Ele entrou.',
          at: CONVERSATION.createdAt,
        },
      ],
    });
    render(<SupportCaseAction caseId="c1" label="Ver a conversa" />);
    fireEvent.click(screen.getByRole('button', { name: 'Ver a conversa' }));
    expect(await screen.findByText(/Recebemos o que você contou/)).toBeTruthy();
  });
});
