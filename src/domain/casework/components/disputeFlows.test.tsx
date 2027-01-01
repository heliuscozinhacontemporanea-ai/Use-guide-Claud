import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../shared/i18n/consoleI18n';
import { PushStack } from '../../../ui/layouts/stack/PushStack';
import type { InMemoryCaseworkApi } from '../adapters/inMemoryCaseworkApi';
import type { CaseDetail } from '../types/casework';
import type { StepUpSheetProps } from '../types/caseworkSession';

const fakes = vi.hoisted(() => ({
  api: null as unknown as InMemoryCaseworkApi,
  toasts: [] as string[],
}));
vi.mock('../factory', () => ({ getCaseworkApi: () => fakes.api }));
vi.mock('sonner', () => ({ toast: { success: (text: string) => fakes.toasts.push(text) } }));

const { InMemoryCaseworkApi: Api } = await import('../adapters/inMemoryCaseworkApi');
const { disputeCase } = await import('../adapters/inMemoryCaseworkFixtures');
const { caseworkPages, openCasePage } = await import('./caseworkPages');
const { useCaseworkConsoleStack } = await import('./useCaseworkConsoleStack');

const ANALYST = ['case.read', 'case.claim', 'case.reply', 'dispute.evidence'];
function StepUpSheet({ open, submitLabel, onOpenChange, onConfirmed }: StepUpSheetProps) {
  if (!open) return null;
  return (
    <div role="dialog" aria-label="Confirme">
      <button type="button" onClick={() => void onConfirmed().then(() => onOpenChange(false))}>
        {submitLabel}
      </button>
    </div>
  );
}

function Console({ permissions }: { permissions: string[] }) {
  const stack = useCaseworkConsoleStack({ permissions: new Set(permissions), StepUpSheet });
  return (
    <PushStack
      backLabel="Voltar"
      onBack={stack.back}
      entries={[
        { key: 'tool', navBar: false, bare: true, render: () => <p>Lista</p> },
        ...stack.entries,
      ]}
    />
  );
}

async function openCase(detail: CaseDetail, permissions = ANALYST) {
  fakes.api.detail = detail;
  render(
    <I18nextProvider i18n={consoleI18n}>
      <Console permissions={permissions} />
    </I18nextProvider>
  );
  await act(async () => openCasePage(detail.id));
  await screen.findByText('Outras ações');
}

const press = async (name: string | RegExp) => {
  const button = await screen.findByRole('button', { name });
  await act(async () => {
    fireEvent.click(button);
  });
};

const choose = async (name: string) => {
  const option = await screen.findByRole('radio', { name });
  await act(async () => {
    fireEvent.click(option);
  });
};

beforeAll(async () => {
  // A página é carregada sob demanda: já em memória, o primeiro teste não espera por ela.
  await import('./CaseworkPageView');
  await consoleI18nReady;
  await consoleI18n.changeLanguage('pt-BR');
});
beforeEach(() => {
  fakes.api = new Api();
  fakes.toasts = [];
  vi.useFakeTimers({ now: new Date('2026-12-05T12:00:00.000Z'), toFake: ['Date'] });
});
afterEach(async () => {
  vi.useRealTimers();
  await act(async () => {
    await caseworkPages.closeAll();
  });
});

describe('compra contestada no console (D56, telas k4 e k5)', () => {
  it('k4: prazo do banco, prova, quem paga se perder, e as duas decisões', async () => {
    await openCase(disputeCase());
    expect(screen.getByRole('heading', { name: 'Contestação no cartão' })).toBeTruthy();
    expect(screen.getByText(/enviar a defesa até 12 de dez\., 23:59/)).toBeTruthy();
    expect(screen.getByText('Entrada registrada')).toBeTruthy();
    expect(screen.getByText(/Versão de 7 de nov\./)).toBeTruthy();
    expect(screen.getByText(/Avisado em 2 de dez\. Pode responder até 11 de dez\./)).toBeTruthy();
    expect(screen.getByText(/o Use Guide paga R\$\s120,00/)).toBeTruthy();
    // Conversar com o parceiro continua ao alcance, sem tomar o lugar da decisão.
    expect(screen.getByRole('button', { name: /Falar com o parceiro no app/ })).toBeTruthy();
    expect(screen.queryByText(/conta excluída/)).toBeNull();
  });

  it('a defesa leva o que a equipe acrescentou', async () => {
    await openCase(disputeCase());
    await press('Enviar defesa ao banco');
    const note = await screen.findByLabelText('Algo a acrescentar (opcional)');
    await act(async () => {
      fireEvent.change(note, { target: { value: 'O grupo entrou junto.' } });
    });
    fakes.api.after = disputeCase(
      { defense: { sentBy: 'staff-lia', sentAt: '2026-12-05T12:00:00.000Z' } },
      { state: 'waiting', waitingFor: 'bank' }
    );
    await press('Enviar defesa');
    await waitFor(() => expect(fakes.toasts).toEqual(['Defesa enviada. O caso espera o banco.']));
    expect(fakes.api.callsTo('sendDisputeDefense')).toEqual([
      [disputeCase().id, 'O grupo entrou junto.'],
    ]);
    expect(await screen.findByText('esperando o banco')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Aceitar a contestação' })).toBeNull();
  });

  it('aceitar pede o motivo e diz o que acontece com o dinheiro', async () => {
    await openCase(disputeCase({ usedAt: null }));
    await press('Aceitar a contestação');
    expect(screen.getByText(/O banco fica com R\$\s120,00 para o comprador/)).toBeTruthy();
    await press('Aceitar contestação');
    expect(await screen.findByRole('alert')).toBeTruthy();
    await choose('Falta prova para defender');
    await press('Aceitar contestação');
    await waitFor(() => expect(fakes.toasts).toEqual(['Contestação aceita.']));
    expect(fakes.api.callsTo('acceptDispute')).toEqual([
      [disputeCase().id, { reason: 'no_evidence', note: '' }],
    ]);
  });

  const pix = {
    method: 'pix',
    status: 'deciding',
    responseDueAt: null,
    usedAt: null,
    partnerReplyDueAt: '2026-12-08T02:59:00.000Z',
    bankDecision: { result: 'lost', at: '2026-12-02T14:05:00.000Z' },
  } as const;

  it('k5: Pix já decidido; com o prazo do parceiro aberto, só termina com prova', async () => {
    await openCase(disputeCase(pix));
    expect(screen.getByRole('heading', { name: 'Contestação de Pix' })).toBeTruthy();
    expect(screen.getByText('sem defesa: o banco já decidiu')).toBeTruthy();
    expect(screen.getByText(/O banco devolveu R\$\s120,00 ao comprador/)).toBeTruthy();
    expect(screen.getByText('Sem entrada registrada')).toBeTruthy();
    expect(screen.getByText(/R\$\s108,00 saem do repasse do parceiro/)).toBeTruthy();
    expect(screen.getByText(/pode mostrar uma prova até 7 de dez\./)).toBeTruthy();
    await press('Concluir caso');
    expect(screen.queryByRole('radio', { name: 'Sem prova de uso' })).toBeNull();
    expect(screen.getByRole('radio', { name: 'Há prova fora do app' })).toBeTruthy();
  });

  it('k5: depois do prazo, quem não tem alçada para cobrir só conclui sem prova', async () => {
    await openCase(
      disputeCase({
        ...pix,
        partnerReplyDueAt: '2026-12-04T02:59:00.000Z',
        coverLimitMinor: 5_000,
      })
    );
    await press('Concluir caso');
    expect(screen.queryByRole('radio', { name: 'Há prova fora do app' })).toBeNull();
    expect(screen.getByText(/passe o caso ao Aprovador financeiro/)).toBeTruthy();
    await choose('Sem prova de uso');
    fakes.api.after = disputeCase(
      { ...pix, status: 'closed', outcome: 'lost_partner_pays' },
      { state: 'resolved', outcome: 'dispute_partner_pays', resolvedAt: '2026-12-05T12:00:00.000Z' }
    );
    await press('Concluir caso');
    await waitFor(() => expect(fakes.toasts).toEqual(['Caso concluído.']));
    expect(fakes.api.callsTo('concludeDispute')).toEqual([
      [disputeCase().id, { reason: 'no_proof', note: '' }],
    ]);
    // Resolvido: o prazo do parceiro não aparece mais.
    expect(await screen.findByText('O parceiro não respondeu')).toBeTruthy();
    expect(screen.queryByText(/pode mostrar uma prova até|Pode responder até/)).toBeNull();
  });

  it('sem alçada e com o prazo aberto, a página diz por que ainda não dá', async () => {
    await openCase(disputeCase({ ...pix, coverLimitMinor: 5_000 }));
    await press('Concluir caso');
    expect(screen.getByText(/Ainda não dá para concluir/)).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('a resposta ao parceiro não encerra o caso', async () => {
    await openCase(disputeCase());
    await press(/Falar com o parceiro no app/);
    expect(await screen.findByLabelText('Mensagem')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });
});
