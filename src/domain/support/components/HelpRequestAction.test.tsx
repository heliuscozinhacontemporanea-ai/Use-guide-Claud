import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { SupportCaseApiPort } from '../ports/supportCaseApiPort';
import type { SupportCase, SupportConversation, SupportDiagnosis } from '../types/supportCase';
import { HelpRequestAction } from './HelpRequestAction';
import { MySupportCasesProvider } from './MySupportCasesProvider';

const api = vi.hoisted(() => ({
  diagnose: vi.fn(),
  open: vi.fn(),
  list: vi.fn(),
  conversation: vi.fn(),
  write: vi.fn(),
  returnTicket: vi.fn(),
}));
vi.mock('../factory', () => ({ getSupportCaseApi: () => api satisfies SupportCaseApiPort }));

const SUBJECT = {
  type: 'ticket_order' as const,
  id: 'o1',
  code: 'UG-7K4M-9XWR',
  title: 'Festa do Branco',
  timeZone: 'America/Fortaleza',
};

const CASE: SupportCase = {
  id: 'c1',
  code: 'AT-5HQ9-W2RD',
  topic: 'ticket_missing',
  role: 'requester',
  progress: 'received',
  createdAt: '2026-12-07T17:02:00.000Z',
  updatedAt: '2026-12-07T17:02:00.000Z',
  subject: { ...SUBJECT, startsAt: null, city: null },
  cause: null,
  returnRequest: null,
  reopenUntil: null,
  canWrite: true,
};

const CONVERSATION: SupportConversation = {
  ...CASE,
  messages: [
    {
      id: 'm1',
      from: 'person',
      teamName: null,
      text: 'O ingresso 2 não aparece para Rafael.',
      at: CASE.createdAt,
    },
  ],
};

const WITH_YOU: SupportDiagnosis = {
  role: 'buyer',
  cause: { code: 'ticket_with_you', facts: { position: 2, date: '2026-12-12T23:00:00.000Z' } },
  choices: [],
  ticket: { id: 't2', position: 2, holderName: 'Rafael Costa' },
};

function setup() {
  const ticketActions = { onTransfer: vi.fn(), onViewTicket: vi.fn() };
  render(
    <MySupportCasesProvider>
      <HelpRequestAction subject={SUBJECT} ticketActions={ticketActions} />
    </MySupportCasesProvider>
  );
  return ticketActions;
}

async function openTopic(name: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Pedir ajuda' }));
  fireEvent.click(await screen.findByRole('button', { name }));
}

describe('HelpRequestAction (D54)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    api.list.mockResolvedValue([]);
    api.conversation.mockResolvedValue(CONVERSATION);
    await i18n.changeLanguage('pt-BR');
  });

  it('mostra a causa, com o que resolve e o atendimento sempre à mão', async () => {
    api.diagnose.mockResolvedValue(WITH_YOU);
    const { onTransfer } = setup();
    await openTopic('Ingresso não aparece');

    expect(await screen.findByText('O ingresso 2 ainda está com você')).toBeTruthy();
    // 23:00 UTC é 20:00 no lugar do evento.
    expect(screen.getByText(/Rafael só vê o ingresso no app.*20:00/)).toBeTruthy();
    expect(screen.getByText('UG-7K4M-9XWR-2')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Falar com o atendimento' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Transferir ingresso 2' }));
    expect(onTransfer).toHaveBeenCalledWith('t2', expect.any(Function));
    // Transferiu: procura a causa de novo, para mostrar com quem o ingresso ficou.
    onTransfer.mock.calls[0]?.[1]();
    await waitFor(() => expect(api.diagnose).toHaveBeenCalledTimes(2));
  });

  it('pergunta qual ingresso quando mais de um pode ser', async () => {
    api.diagnose
      .mockResolvedValueOnce({
        role: 'buyer',
        cause: null,
        choices: [
          { position: 2, holderName: 'Rafael Costa' },
          { position: 3, holderName: 'Bia Souza' },
        ],
        ticket: null,
      })
      .mockResolvedValueOnce(WITH_YOU);
    setup();
    await openTopic('Ingresso não aparece');
    fireEvent.click(await screen.findByRole('button', { name: /Ingresso 2 · Rafael Costa/ }));
    expect(await screen.findByText('O ingresso 2 ainda está com você')).toBeTruthy();
    expect(api.diagnose).toHaveBeenLastCalledWith({
      type: 'ticket_order',
      id: 'o1',
      topic: 'ticket_missing',
      position: 2,
    });
  });

  it('envia o pedido e já mostra a conversa com o protocolo', async () => {
    api.open.mockResolvedValue(CASE);
    setup();
    await openTopic('Outro assunto');
    // Sem causa a procurar, vai direto para a mensagem.
    expect(api.diagnose).not.toHaveBeenCalled();
    fireEvent.change(await screen.findByLabelText('Conte o que aconteceu'), {
      target: { value: '  O ingresso 2 não aparece para Rafael. ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));

    expect((await screen.findAllByText('AT-5HQ9-W2RD')).length).toBeGreaterThan(0);
    expect(api.open).toHaveBeenCalledWith({
      type: 'ticket_order',
      id: 'o1',
      topic: 'other',
      message: 'O ingresso 2 não aparece para Rafael.',
    });
    expect(await screen.findByText(/Recebemos seu pedido/)).toBeTruthy();
  });

  it('recusa do servidor aparece junto do botão, e o texto continua no campo', async () => {
    api.open.mockRejectedValue(Object.assign(new Error('x'), { code: 'RATE_LIMITED' }));
    setup();
    await openTopic('Outro assunto');
    const field = await screen.findByLabelText('Conte o que aconteceu');
    fireEvent.change(field, { target: { value: 'Preciso de ajuda' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Muitas tentativas');
    expect((field as HTMLTextAreaElement).value).toBe('Preciso de ajuda');
  });

  it('a compra mostra os atendimentos que já tem', async () => {
    api.list.mockResolvedValue([
      { ...CASE, progress: 'answered' },
      { ...CASE, id: 'c2', code: 'AT-OUTRA', subject: { ...CASE.subject, id: 'o9' } },
    ]);
    setup();
    expect(await screen.findByText('Atendimentos desta compra')).toBeTruthy();
    expect(screen.getByText('Respondido')).toBeTruthy();
    expect(screen.queryByText('AT-OUTRA')).toBeNull();
  });
});
