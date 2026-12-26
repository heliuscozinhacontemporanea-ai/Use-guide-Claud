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
const { partnerPixCase, refundRecoveryCase } = await import('../adapters/inMemoryCaseworkFixtures');
const { caseworkPages, openCasePage } = await import('./caseworkPages');
const { useCaseworkConsoleStack } = await import('./useCaseworkConsoleStack');

const ANALYST = ['case.read', 'case.claim', 'refund.retry'];
const APPROVER = ['case.read', 'case.claim', 'money.approve'];
const CODE = 'E12345678202601051031abcdefghijk';
const APPROVAL = {
  requestedBy: 'staff-lia',
  requestedAt: '2026-12-10T12:40:00.000Z',
  decidedBy: 'staff-marina',
  decidedAt: '2026-12-10T13:12:00.000Z',
};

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
  await screen.findByText('O que o sistema encontrou');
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
});
afterEach(async () => {
  vi.useRealTimers();
  await act(async () => {
    await caseworkPages.closeAll();
  });
});

describe('reembolso recusado no console (D56, telas k1 a k3)', () => {
  it('k1: a recusa, o dinheiro e a chave coberta; pedir a aprovação tira o caso da pessoa', async () => {
    await openCase(refundRecoveryCase());
    expect(screen.getByRole('heading', { name: 'Reembolso recusado pelo banco' })).toBeTruthy();
    expect(screen.getByText('O banco recusou a devolução')).toBeTruthy();
    expect(screen.getByText(/Cartão perdido ou roubado/)).toBeTruthy();
    expect(screen.getByText('O dinheiro voltou ao saldo')).toBeTruthy();
    expect(screen.getByText(/E-mail a\*\*\*@exemplo\.com/)).toBeTruthy();
    // O sistema abriu o caso, e quem informou a chave foi quem comprou.
    expect(screen.queryByText(/conta excluída/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Responder' })).toBeNull();

    fakes.api.after = null;
    await press('Pedir aprovação do Pix');
    await waitFor(() => expect(caseworkPages.getPages()).toHaveLength(0));
    expect(fakes.api.callsTo('requestPix')).toHaveLength(1);
    expect(fakes.toasts).toEqual(['Pedido enviado a quem aprova.']);
  });

  it('k1 por falta de saldo: tentar de novo vem primeiro, com a segunda etapa quando pedida', async () => {
    await openCase(
      refundRecoveryCase({ cause: 'balance', status: 'retry', failureReason: null, pixKey: null })
    );
    expect(screen.getByRole('heading', { name: 'Reembolso recusado' })).toBeTruthy();
    expect(screen.getByText('O dinheiro não saiu do saldo')).toBeTruthy();
    fakes.api.failNext('STEP_UP_REQUIRED');
    fakes.api.after = refundRecoveryCase({ status: 'retrying' });
    await press('Tentar a devolução de novo');
    await press('Confirmar');
    expect(fakes.api.callsTo('retryRefund')).toHaveLength(2);
    expect(fakes.toasts).toEqual(['Devolução enviada. O caso espera o banco.']);
  });

  it('k2: quem aprova vê o que o sistema conferiu, com a chave coberta', async () => {
    const pending = refundRecoveryCase({
      status: 'approval_pending',
      approval: { requestedBy: 'staff-lia', requestedAt: APPROVAL.requestedAt },
    });
    await openCase(pending, APPROVER);
    await press('Conferir o pagamento');
    expect(await screen.findByText(/^Pedido por Lia S\./)).toBeTruthy();
    expect(screen.getByText('Nenhum outro reembolso desta compra')).toBeTruthy();
    expect(screen.getByText('Sem contestação aberta no banco')).toBeTruthy();
    fakes.api.after = null;
    await press('Aprovar');
    expect(fakes.api.callsTo('decidePix')).toEqual([[pending.id, { approve: true }]]);
    await waitFor(() => expect(caseworkPages.getPages()).toHaveLength(0));
  });

  it('k2 com contestação aberta: não dá para aprovar; recusar pede um motivo', async () => {
    const disputed = refundRecoveryCase({
      status: 'approval_pending',
      approval: { requestedBy: 'staff-lia', requestedAt: APPROVAL.requestedAt },
      checks: {
        alreadyReturnedMinor: 0,
        returnedToBalance: true,
        noOtherRefund: true,
        notDisputed: false,
      },
    });
    await openCase(disputed, APPROVER);
    await press('Conferir o pagamento');
    const approve = await screen.findByRole('button', { name: 'Aprovar' });
    expect((approve as HTMLButtonElement).disabled).toBe(true);
    await press('Recusar');
    await press('Recusar pagamento');
    expect(fakes.api.callsTo('decidePix')).toHaveLength(0);
    await choose('Os dados não conferem');
    fakes.api.after = null;
    await press('Recusar pagamento');
    expect(fakes.api.callsTo('decidePix')).toEqual([
      [disputed.id, { approve: false, reason: 'does_not_match', note: '' }],
    ]);
    // Conferência, recusa e atendimento fecham juntos: o caso foi para outra fila.
    await waitFor(() => expect(caseworkPages.getPages()).toHaveLength(0));
  });

  it('k3: a chave só aparece quando a pessoa pede e some depois de 5 minutos', async () => {
    await openCase(
      refundRecoveryCase(
        { status: 'approved', approval: APPROVAL },
        {
          staffNames: { 'staff-lia': 'Lia S.', 'staff-marina': 'Marina A.' },
        }
      )
    );
    await press('Pagar por Pix');
    expect(await screen.findByText(/^Aprovado por Marina A\./)).toBeTruthy();
    expect(fakes.api.callsTo('revealPixKey')).toHaveLength(0);
    expect(screen.queryByText('ana@exemplo.com')).toBeNull();

    vi.useFakeTimers({ shouldAdvanceTime: true });
    await press('Ver a chave');
    expect(screen.getByRole('button', { name: 'Copiar a chave ana@exemplo.com' })).toBeTruthy();
    expect(screen.getByText(/confira se o nome é Ana Souza/)).toBeTruthy();
    await act(async () => {
      vi.advanceTimersByTime(12_000);
    });
    expect(screen.getByText(/Some em 4:4\d\./)).toBeTruthy();
    await act(async () => {
      vi.advanceTimersByTime(290_000);
    });
    expect(screen.queryByText('ana@exemplo.com')).toBeNull();
    expect(screen.getByRole('button', { name: 'Ver a chave' })).toBeTruthy();
  });

  it('k3: o código do comprovante é conferido antes de marcar como pago', async () => {
    const approved = refundRecoveryCase({ status: 'approved', approval: APPROVAL });
    await openCase(approved);
    await press('Pagar por Pix');
    const code = await screen.findByLabelText('Código da transação, no comprovante');
    fireEvent.change(code, { target: { value: '12345' } });
    await press('Marcar como pago');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(fakes.api.callsTo('markPaidByPix')).toHaveLength(0);
    fireEvent.change(code, { target: { value: ` ${CODE} ` } });
    fakes.api.after = refundRecoveryCase({ status: 'paid' }, { state: 'resolved' });
    await press('Marcar como pago');
    await waitFor(() => expect(caseworkPages.getPages()).toHaveLength(1));
    expect(fakes.api.callsTo('markPaidByPix')).toEqual([[approved.id, CODE]]);
  });

  it('k3 com outro nome no banco: pede outra chave ao comprador e volta ao caso', async () => {
    const approved = refundRecoveryCase({ status: 'approved', approval: APPROVAL });
    await openCase(approved);
    await press('Pagar por Pix');
    await press('O nome é outro ou a chave não existe');
    await choose('O banco mostra outro nome');
    fakes.api.after = refundRecoveryCase({ status: 'awaiting_key', pixKey: null });
    await press('Pedir outra chave');
    expect(fakes.api.callsTo('askAnotherPixKey')).toEqual([[approved.id, 'other_name']]);
    await waitFor(() => expect(caseworkPages.getPages()).toHaveLength(1));
    expect(await screen.findByText('Falta a chave Pix do comprador')).toBeTruthy();
  });
});

describe('parte do parceiro que sai por Pix (B148)', () => {
  const PENDING = { requestedBy: 'staff-lia', requestedAt: APPROVAL.requestedAt };

  it('o caso fala do parceiro, não oferece devolução e pede a aprovação', async () => {
    await openCase(partnerPixCase());
    expect(screen.getByRole('heading', { name: 'Pagar o parceiro por Pix' })).toBeTruthy();
    expect(screen.getByText('O Stripe não repassa mais esta venda')).toBeTruthy();
    expect(screen.getByText('A parte do parceiro já pode ser paga')).toBeTruthy();
    expect(screen.getByText('O parceiro informou a chave Pix')).toBeTruthy();
    expect(screen.getByText(/^o parceiro · /)).toBeTruthy();
    expect(screen.queryByText(/comprador/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tentar a devolução de novo' })).toBeNull();
    fakes.api.after = null;
    await press('Pedir aprovação do Pix');
    await waitFor(() => expect(fakes.api.callsTo('requestPix')).toHaveLength(1));
  });

  it('quem aprova vê a razão social de quem recebe, sem nada do comprador', async () => {
    await openCase(partnerPixCase({ status: 'approval_pending', approval: PENDING }), APPROVER);
    await press('Conferir o pagamento');
    expect(await screen.findByText('Duna Eventos Ltda.')).toBeTruthy();
    expect(screen.getByText('O valor é o do repasse desta venda')).toBeTruthy();
    expect(screen.getByText(/^O serviço terminou há mais de 48 h/)).toBeTruthy();
    expect(screen.queryByText('Já devolvido')).toBeNull();
    expect(screen.queryByText(/quem comprou/)).toBeNull();
    await press('Recusar');
    expect(screen.queryByRole('radio', { name: 'Tentar a devolução de novo antes' })).toBeNull();
    expect(screen.getByRole('radio', { name: 'Os dados não conferem' })).toBeTruthy();
  });

  it('o repasse mudou: quem aprova só recusa, e o pedido novo leva o valor atual', async () => {
    const checks = {
      alreadyReturnedMinor: 0,
      returnedToBalance: true,
      noOtherRefund: false,
      notDisputed: true,
    };
    await openCase(
      partnerPixCase({ status: 'approval_pending', approval: PENDING, checks }),
      APPROVER
    );
    await press('Conferir o pagamento');
    const approve = await screen.findByRole('button', { name: 'Aprovar' });
    expect((approve as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getAllByText('O repasse desta venda mudou').length).toBeGreaterThan(0);
  });

  it('paga com a razão social na conferência do nome, e o aviso é do parceiro', async () => {
    const approved = partnerPixCase({ status: 'approved', approval: APPROVAL });
    fakes.api.pixKey = { ...fakes.api.pixKey, holderName: 'Duna Eventos Ltda.' };
    await openCase(approved);
    await press('Pagar por Pix');
    await press('Ver a chave');
    expect(screen.getByText(/confira se o nome é Duna Eventos Ltda\./)).toBeTruthy();
    expect(screen.getByText(/^O parceiro recebe o aviso e o código/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Código da transação, no comprovante'), {
      target: { value: CODE },
    });
    fakes.api.after = partnerPixCase({ status: 'paid' }, { state: 'resolved' });
    await press('Marcar como pago');
    await waitFor(() =>
      expect(fakes.toasts).toEqual(['Pagamento registrado. O parceiro recebeu o aviso.'])
    );
  });
});
