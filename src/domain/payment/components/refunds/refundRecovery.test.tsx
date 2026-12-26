import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { MyRefundRecovery } from '../../types/refundRecovery';

const m = vi.hoisted(() => ({ list: vi.fn(), inform: vi.fn() }));
vi.mock('../../application/usecases/listMyRefundRecoveriesUseCase', () => ({
  listMyRefundRecoveriesUseCase: m.list,
}));
vi.mock('../../application/usecases/informRefundPixKeyUseCase', () => ({
  informRefundPixKeyUseCase: m.inform,
}));

import { refundPixKeySchema } from '../../schemas/refundPixKeySchema';
import { refundRecoveryCard, refundTimeline } from '../../utils/refundRecoveryView';
import { MyRefundRecoveriesProvider } from './MyRefundRecoveriesProvider';
import { RefundRecoveryStatus } from './RefundRecoveryStatus';

const CODE = 'E12345678202701051331abcdefghijk';
const recovery = (overrides: Partial<MyRefundRecovery> = {}): MyRefundRecovery => ({
  id: 'rr_ticket_rf-1',
  sourceKind: 'ticket',
  referenceType: 'ticket_order',
  referenceId: 'ord-1',
  title: 'Luau na Duna',
  code: null,
  amountMinor: 15_000,
  status: 'needs_key',
  refusedByBank: true,
  requestedAt: '2026-12-28T12:14:00.000Z',
  refusedAt: '2027-01-04T19:20:00.000Z',
  keyRefusedAt: null,
  pixKey: null,
  payment: null,
  finishedAt: null,
  ...overrides,
});
const KEY = {
  kind: 'email',
  masked: 'a***@exemplo.com',
  receivedAt: '2027-01-04T21:02:00.000Z',
} as const;

const show = (referenceId = 'ord-1') =>
  render(
    <MyRefundRecoveriesProvider>
      <RefundRecoveryStatus sale={{ referenceType: 'ticket_order', referenceId }} />
    </MyRefundRecoveriesProvider>
  );
const openSheet = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Informar chave Pix' }));
  await screen.findByText('Reembolso de Luau na Duna');
};
const send = () => fireEvent.click(screen.getByRole('button', { name: 'Enviar chave' }));

describe('reembolso recusado, para quem comprou (D56, telas r1 a r3)', () => {
  beforeEach(async () => {
    m.list.mockReset().mockResolvedValue([recovery()]);
    m.inform.mockReset();
    await i18n.changeLanguage('pt-BR');
  });

  it('r1: diz o que houve, quanto e os passos; outra compra não mostra nada', async () => {
    const { unmount } = show();
    expect(await screen.findByText('O banco não aceitou o reembolso')).toBeTruthy();
    expect(screen.getByText(/^Os R\$\s150,00 voltaram para o Use Guide/)).toBeTruthy();
    expect(screen.getAllByRole('listitem').map((step) => step.textContent)).toEqual([
      expect.stringContaining('Compra cancelada'),
      expect.stringContaining('Reembolso enviado ao banco'),
      expect.stringContaining('Recusado pelo banco'),
    ]);
    unmount();
    const { container } = show('ord-2');
    await waitFor(() => expect(m.list).toHaveBeenCalledTimes(2));
    expect(container.textContent).toBe('');
  });

  it('r2: envia o e-mail e a compra passa a mostrar que o Pix está a caminho', async () => {
    m.inform.mockResolvedValue(recovery({ status: 'in_progress', pixKey: KEY }));
    show();
    await openSheet();
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: ' ana@exemplo.com ' } });
    send();
    await waitFor(() =>
      expect(m.inform).toHaveBeenCalledWith('rr_ticket_rf-1', {
        kind: 'email',
        value: 'ana@exemplo.com',
      })
    );
    expect(await screen.findByText('Seu Pix está a caminho')).toBeTruthy();
    expect(screen.getByText(/para a\*\*\*@exemplo\.com em até 2 dias úteis/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Informar chave Pix' })).toBeNull();
  });

  it('r2: CPF é recusado na tela, com o motivo; trocar o tipo limpa o campo', async () => {
    show();
    await openSheet();
    fireEvent.click(screen.getByRole('button', { name: 'Chave aleatória' }));
    fireEvent.change(screen.getByLabelText('Chave aleatória'), {
      target: { value: '529.982.247-25' },
    });
    send();
    expect(await screen.findByRole('alert')).toHaveTextContent('Não aceitamos CPF nem CNPJ.');
    fireEvent.click(screen.getByRole('button', { name: 'E-mail' }));
    expect((screen.getByLabelText('E-mail') as HTMLInputElement).value).toBe('');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(m.inform).not.toHaveBeenCalled();
  });

  it('r2: se a equipe já avançou, explica e busca o passo novo', async () => {
    m.inform.mockRejectedValue(new Error('RECOVERY_WRONG_STEP'));
    show();
    await openSheet();
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'ana@exemplo.com' } });
    send();
    expect(await screen.findByRole('alert')).toHaveTextContent('já está em outro passo');
    await waitFor(() => expect(m.list).toHaveBeenCalledTimes(2));
  });

  it('r3: pago, com para onde foi e o código inteiro', async () => {
    m.list.mockResolvedValue([
      recovery({
        status: 'paid_by_pix',
        pixKey: KEY,
        payment: { paidAt: '2027-01-05T13:31:00.000Z', transactionCode: CODE },
      }),
    ]);
    show();
    expect(await screen.findByText('Reembolso pago por Pix')).toBeTruthy();
    expect(screen.getByText(`Código ${CODE}`)).toBeTruthy();
  });

  it('cada situação tem o próprio aviso, e a demora que não é do banco não pede nada', () => {
    expect(refundRecoveryCard(recovery({ keyRefusedAt: '2027-01-05T10:00:00.000Z' }))).toBe(
      'key_again'
    );
    expect(refundRecoveryCard(recovery({ status: 'in_progress' }))).toBe('retrying');
    const ours = recovery({ status: 'in_progress', refusedByBank: false });
    expect(refundRecoveryCard(ours)).toBe('delayed');
    const steps = refundTimeline(ours, i18n.t, 'pt-BR').map(({ id }) => id);
    expect(steps).toEqual(['source_ticket', 'stuck']);
  });

  it('esquema: e-mail, telefone em E.164 e chave aleatória; nada de documento', () => {
    const ok = (kind: string, value: string) =>
      refundPixKeySchema.safeParse({ kind, value }).success;
    expect(ok('email', 'ana@exemplo.com')).toBe(true);
    expect(ok('phone', '+5588999990000')).toBe(true);
    expect(ok('phone', '52998224725')).toBe(false);
    expect(ok('random', '123e4567-e89b-12d3-a456-426614174000')).toBe(true);
    expect(ok('random', '123e4567')).toBe(false);
    expect(ok('email', '11.222.333/0001-81')).toBe(false);
    expect(ok('cpf', '52998224725')).toBe(false);
  });
});
