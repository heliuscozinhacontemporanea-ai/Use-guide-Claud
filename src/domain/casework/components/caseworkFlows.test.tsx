import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../shared/i18n/consoleI18n';
import { PushStack } from '../../../ui/layouts/stack/PushStack';
import type { InMemoryCaseworkApi } from '../adapters/inMemoryCaseworkApi';
import type { StepUpSheetProps } from '../types/caseworkSession';

const fakes = vi.hoisted(() => ({
  api: null as unknown as InMemoryCaseworkApi,
  toasts: [] as string[],
}));
vi.mock('../factory', () => ({ getCaseworkApi: () => fakes.api }));
vi.mock('sonner', () => ({ toast: { success: (text: string) => fakes.toasts.push(text) } }));

const { InMemoryCaseworkApi: Api } = await import('../adapters/inMemoryCaseworkApi');
const { caseDetail, caseSummary, purchaseRecord, purchaseRow } = await import(
  '../adapters/inMemoryCaseworkFixtures'
);
const { CasesToolContent } = await import('./cases/CasesToolContent');
const { SearchToolContent } = await import('./search/SearchToolContent');
const { useCaseworkConsoleStack } = await import('./useCaseworkConsoleStack');
const { caseworkPages, openCasePage } = await import('./caseworkPages');

const AGENT = [
  'case.read',
  'case.claim',
  'case.reply',
  'case.requestInfo',
  'case.decide',
  'case.reopen',
  'case.recordContact',
  'record.read',
];
/** Definido depois de os textos carregarem. */
let TOPIC = '';
const LEAD = [...AGENT, 'refund.decide', 'ticket.returnManually'];

/** No lugar da folha da equipe: o teste dela está no domínio `staff`. */
function StepUpSheet({
  open,
  description,
  submitLabel,
  onOpenChange,
  onConfirmed,
}: StepUpSheetProps) {
  if (!open) return null;
  return (
    <div role="dialog" aria-label="Confirme">
      <p>{description}</p>
      <button type="button" onClick={() => void onConfirmed().then(() => onOpenChange(false))}>
        {submitLabel}
      </button>
    </div>
  );
}

function Console({ tool, permissions }: { tool: 'cases' | 'search'; permissions: string[] }) {
  const session = { permissions: new Set(permissions), StepUpSheet };
  const stack = useCaseworkConsoleStack(session);
  return (
    <PushStack
      backLabel="Voltar"
      onBack={stack.back}
      entries={[
        {
          key: 'tool',
          navBar: false,
          bare: true,
          render: () =>
            tool === 'cases' ? (
              <CasesToolContent wide={false} />
            ) : (
              <SearchToolContent permissions={session.permissions} />
            ),
        },
        ...stack.entries,
      ]}
    />
  );
}

function renderTool(tool: 'cases' | 'search', permissions: string[] = AGENT) {
  render(
    <I18nextProvider i18n={consoleI18n}>
      <Console tool={tool} permissions={permissions} />
    </I18nextProvider>
  );
}

const click = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const submitButton = async (name: string | RegExp) => {
  const found = (await screen.findAllByRole('button', { name })).find(
    (element) => element.getAttribute('type') === 'submit'
  );
  if (!found) throw new Error(`sem o botão ${name}`);
  return found;
};

async function openCase(permissions = AGENT) {
  renderTool('cases', permissions);
  await act(async () => openCasePage('case-1'));
  await screen.findByRole('heading', { name: TOPIC });
}

async function searchFor(text: string, permissions = AGENT) {
  renderTool('search', permissions);
  const field = screen.getByRole('searchbox');
  fireEvent.change(field, { target: { value: text } });
  await act(async () => {
    fireEvent.submit(field);
  });
}

beforeAll(async () => {
  Element.prototype.scrollIntoView = vi.fn();
  await consoleI18nReady;
  await consoleI18n.changeLanguage('pt-BR');
  TOPIC = consoleI18n.t('casework.topics.ticket_missing');
  // Páginas sob demanda: carregadas antes, como faz o pré-carregamento do console.
  await import('./CaseworkPageView');
});

beforeEach(() => {
  fakes.api = new Api();
  fakes.toasts.length = 0;
});

afterEach(async () => {
  await act(async () => {
    await caseworkPages.closeAll();
  });
  window.history.replaceState(null, '');
});

describe('Casos', () => {
  it('abre em Comigo, troca de lista e carrega a próxima página', async () => {
    fakes.api.lists = {
      mine: [[caseSummary()]],
      queue: [
        [caseSummary({ id: 'case-2', code: 'AT-2222-2222' })],
        [caseSummary({ id: 'case-3', code: 'AT-3333-3333' })],
      ],
    };
    renderTool('cases');
    expect(await screen.findByText('AT-4CVH-6P2F · Sunset na Duna')).toBeInTheDocument();
    await click(await button('Na fila'));
    expect(await screen.findByText(/AT-2222-2222/)).toBeInTheDocument();
    await click(await button('Ver mais'));
    expect(await screen.findByText(/AT-3333-3333/)).toBeInTheDocument();
    await click(await button('Resolvidos'));
    expect(await screen.findByText('Nenhum caso resolvido.')).toBeInTheDocument();
  });

  it('erro na lista: diz o que houve e tenta de novo', async () => {
    fakes.api.lists = { mine: [[caseSummary()]] };
    fakes.api.failNext('INTERNAL_ERROR');
    renderTool('cases');
    await click(await button('Tentar de novo'));
    expect(await screen.findByText(/AT-4CVH-6P2F/)).toBeInTheDocument();
  });

  it('abre o atendimento uma vez só: relato, causa, compra e histórico', async () => {
    fakes.api.lists = { mine: [[caseSummary()]] };
    renderTool('cases');
    await click(await button(/AT-4CVH-6P2F/));
    const heading = await screen.findByRole('heading', { name: TOPIC });
    expect(heading).toBeInTheDocument();
    expect(screen.getByText('Atendimento 1 · com você')).toBeInTheDocument();
    expect(screen.getByText('O Rafael não recebeu o ingresso dele.')).toBeInTheDocument();
    expect(screen.getByText('Ingresso 2 nunca foi transferido')).toBeInTheDocument();
    expect(screen.getByText(/^Pode transferir até/)).toBeInTheDocument();
    expect(screen.getByText('O que aconteceu')).toBeInTheDocument();
    // Cada leitura fica na Auditoria: a página de resposta usa o que já foi lido.
    await click(await button('Responder'));
    await screen.findByRole('textbox', { name: 'Mensagem' });
    expect(fakes.api.callsTo('getCase')).toEqual([['case-1']]);
  });
});

describe('Atendimento', () => {
  it('assumir atualiza a página, e soltar devolve à fila com aviso', async () => {
    fakes.api.detail = caseDetail({ mine: false, canClaim: true, state: 'queued' });
    await openCase();
    expect(screen.queryByRole('button', { name: 'Responder' })).not.toBeInTheDocument();
    await click(await button('Assumir'));
    expect(await screen.findByRole('button', { name: 'Responder' })).toBeInTheDocument();
    fakes.api.after = caseDetail({ mine: false, canClaim: true, state: 'queued' });
    await click(await button(/^Devolver à fila/));
    expect(await screen.findByRole('button', { name: 'Assumir' })).toBeInTheDocument();
    expect(fakes.toasts).toEqual(['Caso devolvido à fila.']);
  });

  it('outra pessoa assumiu antes: mostra o motivo e lê de novo', async () => {
    fakes.api.detail = caseDetail({ mine: false, canClaim: true, state: 'queued' });
    await openCase();
    fakes.api.failNext('CASE_ALREADY_CLAIMED');
    fakes.api.detail = caseDetail({ mine: false, canClaim: false });
    await click(await button('Assumir'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      consoleI18n.t('errors.CASE_ALREADY_CLAIMED')
    );
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Assumir' })).not.toBeInTheDocument()
    );
  });

  it('responder: a pronta já vem escrita, troca, e a página fecha depois de enviar', async () => {
    await openCase();
    await click(await button('Responder'));
    const text = await screen.findByRole('textbox', { name: 'Mensagem' });
    expect(text).toHaveValue('Oi, Ana. O ingresso 2 ainda está com você.');
    expect(screen.getByText('Para @ana.souza, no app')).toBeInTheDocument();
    const replies = screen.getByRole('group', { name: 'Respostas prontas' });
    await click(within(replies).getAllByRole('button')[1] as HTMLElement);
    expect(text).toHaveValue('Oi, Ana. Vamos olhar o seu caso.');
    fireEvent.change(text, { target: { value: 'Oi, Ana. Já resolvemos.' } });
    await click(screen.getByRole('radio', { name: /^Resolver/ }));
    fakes.api.after = caseDetail({
      state: 'resolved',
      mine: false,
      resolvedAt: '2026-12-09T21:18:00.000Z',
      reopenUntil: '2099-12-16T21:18:00.000Z',
    });
    await click(await submitButton('Enviar resposta'));
    await waitFor(() => expect(caseworkPages.getPages()).toHaveLength(1));
    expect(fakes.api.callsTo('reply')).toEqual([
      ['case-1', { text: 'Oi, Ana. Já resolvemos.', thread: 'requester', after: 'resolve' }],
    ]);
    expect(fakes.toasts).toEqual(['Resposta enviada.']);
    expect(await screen.findByText('Resolvido em 18 min')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reabrir' })).toBeInTheDocument();
  });

  it('responder a quem recebeu: conversa separada, sem pronta e sempre aguardando', async () => {
    fakes.api.detail = caseDetail({
      receiver: { uid: 'user-bia', username: 'bia.souza', shortName: 'Bia S.' },
      returnRequest: {
        position: 3,
        reason: 'wrong_person',
        askedBy: 'staff-lia',
        askedAt: '2026-12-09T21:00:00.000Z',
        dueAt: '2026-12-10T21:00:00.000Z',
        status: 'answered',
      },
    });
    await openCase();
    await click(await button('Responder'));
    await click(await button('Quem recebeu'));
    const text = await screen.findByRole('textbox', { name: 'Mensagem' });
    expect(text).toHaveValue('');
    expect(screen.getByText('Para @bia.souza, no app')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    await click(await submitButton('Enviar resposta'));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    fireEvent.change(text, { target: { value: 'Oi, Bia.' } });
    await click(await submitButton('Enviar resposta'));
    await waitFor(() =>
      expect(fakes.api.callsTo('reply')).toEqual([
        ['case-1', { text: 'Oi, Bia.', thread: 'receiver', after: 'wait' }],
      ])
    );
  });

  it('passar adiante para fila que a pessoa não vê: fecha as duas páginas', async () => {
    await openCase();
    await click(await button(/^Passar adiante/));
    await click(await screen.findByRole('radio', { name: 'Acima da minha alçada' }));
    fakes.api.after = null;
    await click(await submitButton('Passar adiante'));
    await waitFor(() => expect(caseworkPages.getPages()).toEqual([]));
    expect(fakes.api.callsTo('forward')).toEqual([
      ['case-1', { to: 'support2', reason: 'above_limit', note: '' }],
    ]);
    expect(fakes.toasts).toEqual(['Caso enviado para Atendimento 2.']);
  });

  it('decisão sem motivo não é enviada', async () => {
    await openCase();
    await click(await button(/^Passar adiante/));
    await click(await submitButton('Passar adiante'));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(fakes.api.callsTo('forward')).toEqual([]);
  });

  it('pedir a devolução: o único ingresso transferido e 24 h já vêm escolhidos', async () => {
    await openCase();
    await click(await button(/^Pedir a devolução/));
    expect(await screen.findByRole('radio', { name: 'Ingresso 3 · @bia.souza' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '24 h' })).toBeChecked();
    await click(
      screen.getByRole('radio', { name: consoleI18n.t('casework.returnReasons.wrong_person') })
    );
    await click(await submitButton('Enviar pedido'));
    await waitFor(() =>
      expect(fakes.api.callsTo('askReturn')).toEqual([
        ['case-1', { position: 3, hours: 24, reason: 'wrong_person' }],
      ])
    );
  });

  it('avisar a Operação técnica exige contar o que falhou', async () => {
    await openCase();
    await click(await button(/^Avisar a Operação técnica/));
    await click(await submitButton('Enviar'));
    expect(await screen.findByText(consoleI18n.t('casework.form.note'))).toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'O QR não abre' } });
    await click(await submitButton('Enviar'));
    await waitFor(() =>
      expect(fakes.api.callsTo('reportFailure')).toEqual([['case-1', 'O QR não abre']])
    );
  });

  it('devolver o valor: mostra quanto, pede a senha quando preciso e segue sozinho', async () => {
    await openCase(LEAD);
    await click(await button(/^Devolver o valor/));
    expect(await screen.findByText(/^R\$\s369,00$/)).toBeInTheDocument();
    await click(
      screen.getByRole('radio', {
        name: consoleI18n.t('casework.appFailureReasons.ticket_not_issued'),
      })
    );
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Ingresso não emitido' } });
    fakes.api.failNext('STEP_UP_REQUIRED');
    fakes.api.refundOutcome = 'awaiting_second_person';
    await click(await submitButton(/^Devolver R\$/));
    const dialog = await screen.findByRole('dialog', { name: 'Confirme' });
    expect(dialog).toHaveTextContent(consoleI18n.t('casework.stepUp.money'));
    await click(within(dialog).getByRole('button'));
    await waitFor(() => expect(caseworkPages.getPages()).toHaveLength(1));
    const sent = ['case-1', { reason: 'ticket_not_issued', note: 'Ingresso não emitido' }];
    expect(fakes.api.callsTo('refundAppFailure')).toEqual([sent, sent]);
    expect(fakes.toasts).toEqual([consoleI18n.t('casework.refund.awaiting')]);
  });

  it('recusa do servidor fica na página, com o texto do código', async () => {
    await openCase(LEAD);
    await click(await button(/^Devolver o valor/));
    await click(
      await screen.findByRole('radio', { name: consoleI18n.t('casework.appFailureReasons.other') })
    );
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'QR em branco' } });
    fakes.api.failNext('INTERNAL_ERROR');
    await click(await submitButton(/^Devolver R\$/));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      consoleI18n.t('errors.INTERNAL_ERROR')
    );
    expect(caseworkPages.getPages()).toHaveLength(2);
    expect(fakes.toasts).toEqual([]);
  });

  it('devolução pela equipe: diz de quem para quem antes de decidir', async () => {
    fakes.api.detail = caseDetail({
      receiver: { uid: 'user-bia', username: 'bia.souza', shortName: 'Bia S.' },
      returnRequest: {
        position: 3,
        reason: 'wrong_person',
        askedBy: 'staff-rui',
        askedAt: '2026-12-08T21:00:00.000Z',
        dueAt: '2026-12-09T21:00:00.000Z',
        status: 'expired',
      },
    });
    await openCase(LEAD);
    await click(await button(/^Devolver o ingresso/));
    expect(
      await screen.findByText(/O ingresso 3 volta para @ana\.souza na hora/)
    ).toBeInTheDocument();
    await click(
      screen.getByRole('radio', { name: consoleI18n.t('casework.manualReturnReasons.no_answer') })
    );
    await click(await submitButton('Devolver ingresso'));
    await waitFor(() =>
      expect(fakes.api.callsTo('returnByTeam')).toEqual([
        ['case-1', { reason: 'no_answer', note: '' }],
      ])
    );
  });
});

describe('Busca', () => {
  it('só busca ao enviar; o número do ingresso mostra com quem ele está', async () => {
    fakes.api.result = {
      purchases: [
        purchaseRow({
          matchedTicket: {
            position: 2,
            status: 'issued',
            holder: { uid: 'user-ana', username: 'ana.souza', shortName: 'Ana S.' },
            transferred: false,
          },
          cases: [
            {
              id: 'case-1',
              code: 'AT-4CVH-6P2F',
              topic: 'ticket_missing',
              state: 'claimed',
              createdAt: '2026-12-09T21:00:00.000Z',
            },
          ],
        }),
      ],
      cases: [],
      people: [],
    };
    renderTool('search');
    const field = screen.getByRole('searchbox');
    fireEvent.change(field, { target: { value: '7k4m9xwr-2' } });
    expect(fakes.api.calls).toEqual([]);
    await act(async () => {
      fireEvent.submit(field);
    });
    expect(fakes.api.callsTo('search')).toEqual([['7k4m9xwr-2']]);
    expect(await screen.findByText('UG-7K4M-9XWR · 3 ingressos')).toBeInTheDocument();
    expect(screen.getByText('Você buscou o ingresso 2')).toBeInTheDocument();
    expect(screen.getByText('UG-7K4M-9XWR-2 · nunca transferido')).toBeInTheDocument();
    // Com atendimento ligado, a ficha abre direto.
    await click(await button(/UG-7K4M-9XWR · 3 ingressos/));
    await waitFor(() =>
      expect(caseworkPages.getPages()).toEqual([
        { view: 'record', purchase: { type: 'ticket_order', id: 'order-1' } },
      ])
    );
  });

  it('não encontrado: fala de número ou de pessoa, e limpar tira o resultado', async () => {
    await searchFor('7K4M9XWR');
    expect(
      await screen.findByText('Nenhuma compra com esse número. Confira e tente de novo.')
    ).toBeInTheDocument();
    await click(await button('Limpar busca'));
    expect(screen.queryByText(/^Nenhuma compra/)).not.toBeInTheDocument();
  });

  it('pessoa sem compra', async () => {
    fakes.api.result = {
      purchases: [],
      cases: [],
      people: [{ uid: 'user-ana', username: 'ana.souza', shortName: 'Ana S.' }],
    };
    await searchFor('@ana.souza');
    expect(await screen.findByText('@ana.souza')).toBeInTheDocument();
    expect(screen.getByText('Esta conta não tem compras.')).toBeInTheDocument();
  });

  it('compra sem atendimento: quem atende registra o contato, e a ficha abre no lugar', async () => {
    fakes.api.result = { purchases: [purchaseRow()], cases: [], people: [] };
    await searchFor('7K4M9XWR');
    await click(await button(/UG-7K4M-9XWR/));
    await click(await screen.findByRole('radio', { name: 'WhatsApp' }));
    await click(screen.getByRole('radio', { name: TOPIC }));
    fireEvent.change(screen.getByRole('textbox', { name: /contou/ }), {
      target: { value: 'O ingresso 2 não chegou' },
    });
    await click(await submitButton('Registrar'));
    await waitFor(() =>
      expect(caseworkPages.getPages()).toEqual([
        { view: 'record', purchase: { type: 'ticket_order', id: 'order-1' } },
      ])
    );
    expect(fakes.api.callsTo('recordContact')[0]?.[1]).toEqual({
      topic: 'ticket_missing',
      channel: 'whatsapp',
      note: 'O ingresso 2 não chegou',
    });
    expect(fakes.api.callsTo('openRecord')).toEqual([
      [{ type: 'ticket_order', id: 'order-1' }, undefined],
    ]);
  });

  it('com leitura sem caso, o motivo vai junto na abertura da ficha', async () => {
    fakes.api.result = { purchases: [purchaseRow()], cases: [], people: [] };
    await searchFor('7K4M9XWR', ['record.read', 'record.readWithoutCase']);
    await click(await button(/UG-7K4M-9XWR/));
    await click(
      await screen.findByRole('radio', {
        name: consoleI18n.t('casework.recordReasons.fraud_check'),
      })
    );
    await click(await submitButton('Abrir ficha'));
    await waitFor(() =>
      expect(fakes.api.callsTo('openRecord')).toEqual([
        [{ type: 'ticket_order', id: 'order-1' }, 'fraud_check'],
      ])
    );
  });
});

describe('Ficha da compra', () => {
  it('mostra com quem está cada ingresso, o dinheiro e os atendimentos', async () => {
    fakes.api.record = purchaseRecord({
      cases: [
        {
          id: 'case-1',
          code: 'AT-4CVH-6P2F',
          topic: 'ticket_missing',
          state: 'claimed',
          createdAt: '2026-12-09T21:00:00.000Z',
        },
      ],
    });
    renderTool('search');
    await act(async () =>
      caseworkPages.push({ view: 'record', purchase: { type: 'ticket_order', id: 'order-1' } })
    );
    const tickets = await screen.findByRole('list', { name: 'Ingressos' });
    expect(within(tickets).getAllByRole('listitem')).toHaveLength(3);
    expect(within(tickets).getByText('3 · Bia S.')).toBeInTheDocument();
    expect(screen.getByText('Leitura registrada na Auditoria.')).toBeInTheDocument();
    // Da ficha para o atendimento e de volta: não empilha as mesmas páginas sem fim.
    await click(await button(/AT-4CVH-6P2F/));
    await screen.findByRole('heading', { name: TOPIC });
    await click(await button(/Sunset na Duna/));
    await waitFor(() => expect(caseworkPages.getPages()).toHaveLength(1));
  });

  it('erro ao abrir: diz o motivo', async () => {
    fakes.api.failNext('RECORD_NEEDS_CASE');
    renderTool('search');
    await act(async () =>
      caseworkPages.push({ view: 'record', purchase: { type: 'booking', id: 'booking-1' } })
    );
    expect(await screen.findByText(consoleI18n.t('errors.RECORD_NEEDS_CASE'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });
});
