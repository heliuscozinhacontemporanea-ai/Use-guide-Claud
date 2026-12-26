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
const { outsideRefundCase, stripeAlertCase, stripeFeeCase, unmatchedPaymentCase } = await import(
  '../adapters/inMemoryCaseworkFixtures'
);
const { caseworkPages, openCasePage } = await import('./caseworkPages');
const { useCaseworkConsoleStack } = await import('./useCaseworkConsoleStack');

const ANALYST = new Set(['case.read', 'case.claim', 'refund.retry']);
const StepUpSheet = (_props: StepUpSheetProps) => null;

function Console() {
  const stack = useCaseworkConsoleStack({ permissions: ANALYST, StepUpSheet });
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

async function openCase(detail: CaseDetail) {
  fakes.api.detail = detail;
  render(
    <I18nextProvider i18n={consoleI18n}>
      <Console />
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
  vi.useFakeTimers({ now: new Date('2026-12-24T14:00:00.000Z'), toFake: ['Date'] });
});
afterEach(async () => {
  vi.useRealTimers();
  await act(async () => {
    await caseworkPages.closeAll();
  });
});

describe('o que a conferência com o Stripe achou, no console (D56)', () => {
  it('voltou tudo antes do serviço: dá para cancelar, e a tela diz quando o parceiro recebe', async () => {
    await openCase(outsideRefundCase());
    expect(screen.getByRole('heading', { name: 'Reembolso feito fora do app' })).toBeTruthy();
    expect(screen.getByText(/^Cancelar: a vaga volta à venda/)).toBeTruthy();
    expect(
      screen.getByText(/a parte do parceiro, R\$\s80,00, sai por Pix a partir de 05 de jan/)
    ).toBeTruthy();
    expect(screen.queryByText(/^Manter:/)).toBeNull();
    expect(screen.queryByRole('button', { name: /(Manter|Pagar)/ })).toBeNull();
    expect(screen.getAllByText(/R\$\s83,00 devolvidos fora do app/).length).toBeGreaterThan(0);
    expect(screen.getByText(/o repasse está parado até a decisão/)).toBeTruthy();
    expect(screen.queryByText(/conta excluída/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Responder/ })).toBeNull();
  });

  it('cancelar pede o motivo, avisa o que acontece e termina o caso', async () => {
    await openCase(outsideRefundCase());
    await press('Cancelar a compra');
    expect(screen.getByText(/nenhum outro reembolso sai/)).toBeTruthy();
    const [, submit] = screen.getAllByRole('button', { name: 'Cancelar a compra' });
    const button = submit ?? screen.getByRole('button', { name: 'Cancelar a compra' });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(fakes.api.callsTo('cancelRefundedPurchase')).toEqual([]);
    await choose('O comprador pediu');
    fakes.api.after = outsideRefundCase({}, { state: 'resolved', outcome: 'purchase_canceled' });
    await act(async () => {
      fireEvent.click(button);
    });
    await waitFor(() => expect(fakes.toasts).toEqual(['Compra cancelada.']));
    // Decidido: a frase que diz o que falta decidir sai.
    expect(screen.queryByText(/o repasse está parado até a decisão/)).toBeNull();
    expect(fakes.api.callsTo('cancelRefundedPurchase')).toEqual([
      [outsideRefundCase().id, { reason: 'buyer_asked', note: '' }],
    ]);
  });

  it('voltou uma parte pequena: não cancela, e manter diz quanto o Use Guide paga', async () => {
    await openCase(
      outsideRefundCase({
        cancelBlock: 'partial',
        keepBlock: null,
        partnerPix: null,
        refundedMinor: 1_000,
      })
    );
    expect(screen.getByText(/^Só parte do valor voltou/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cancelar a compra' })).toBeNull();
    await press('Manter a compra');
    expect(screen.getByText(/O Use Guide paga R\$\s10,00\. Ninguém recebe aviso/)).toBeTruthy();
    await choose('Acordo com o comprador');
    const buttons = screen.getAllByRole('button', { name: 'Manter a compra' });
    await act(async () => {
      fireEvent.click(buttons.at(-1) as HTMLElement);
    });
    await waitFor(() => expect(fakes.toasts).toEqual(['Compra mantida.']));
    expect(fakes.api.callsTo('keepRefundedPurchase')).toEqual([
      [outsideRefundCase().id, { reason: 'agreement', note: '' }],
    ]);
  });

  const partnerPix = { amountMinor: 8_000, from: '2026-12-20T23:00:00.000Z' };

  it('já usada e com tudo devolvido: o parceiro recebe por Pix, com motivo (B148)', async () => {
    await openCase(
      outsideRefundCase({ cancelBlock: 'used', partnerPix: { ...partnerPix, block: null } })
    );
    expect(screen.getByText(/A compra já foi usada/)).toBeTruthy();
    expect(screen.getByText(/o Use Guide paga R\$\s80,00 ao parceiro/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /(Cancelar|Manter) a compra/ })).toBeNull();
    await press('Pagar o parceiro por Pix');
    expect(
      screen.getByText(/O Use Guide paga R\$\s80,00\. O parceiro recebe um aviso/)
    ).toBeTruthy();
    await choose('Devolvido por engano');
    fakes.api.after = outsideRefundCase({}, { state: 'resolved', outcome: 'purchase_kept_pix' });
    const buttons = screen.getAllByRole('button', { name: 'Pagar o parceiro por Pix' });
    await act(async () => {
      fireEvent.click(buttons.at(-1) as HTMLElement);
    });
    await waitFor(() => expect(fakes.toasts).toEqual(['Chave Pix pedida ao parceiro.']));
    expect(fakes.api.callsTo('payPartnerByPix')).toEqual([
      [outsideRefundCase().id, { reason: 'by_mistake', note: '' }],
    ]);
  });

  it.each([
    ['held', /sai por Pix quando terminar o que segura a venda/],
    ['limit', /passa da sua alçada: passe o caso ao Aprovador financeiro/],
  ] as const)(
    'parte do parceiro por Pix, %s: explica e não mostra o botão',
    async (block, text) => {
      await openCase(
        outsideRefundCase({ cancelBlock: 'used', partnerPix: { ...partnerPix, block } })
      );
      expect(screen.getByText(text)).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Pagar o parceiro por Pix' })).toBeNull();
    }
  );

  it('acima da alçada: explica a quem passar, sem o botão de manter', async () => {
    await openCase(
      outsideRefundCase({
        keepBlock: 'limit',
        partnerPix: null,
        refundedMinor: 30_000,
        paidMinor: 90_000,
        cancelBlock: 'partial',
      })
    );
    expect(screen.getByText(/Voltaram R\$\s300,00 de R\$\s900,00/)).toBeTruthy();
    expect(screen.getByText(/passe o caso ao Aprovador financeiro/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Manter a compra' })).toBeNull();
  });

  it('pagamento sem compra: devolve inteiro, com o valor no botão', async () => {
    await openCase(unmatchedPaymentCase());
    expect(screen.getByText(/R\$\s83,00 pagos depois do prazo/)).toBeTruthy();
    await press('Devolver ao comprador');
    await press(/^Devolver R\$\s83,00$/);
    await waitFor(() => expect(fakes.toasts).toEqual(['Devolução enviada ao banco.']));
    expect(fakes.api.callsTo('returnPayment')).toEqual([[unmatchedPaymentCase().id, '']]);
  });

  it('avisos do Stripe parados: sem compra, sem decisão, e termina sozinho', async () => {
    await openCase(stripeAlertCase());
    expect(screen.getByText('O Stripe não avisa o app')).toBeTruthy();
    expect(screen.getByText(/^Desde hoje, 10:07/)).toBeTruthy();
    expect(screen.getByText(/O caso termina sozinho quando os avisos voltarem/)).toBeTruthy();
    expect(screen.queryByText('Sunset na Duna')).toBeNull();
  });
  it('tarifa do Stripe diferente: diz quanto, onde ajustar, e termina sozinho (D57)', async () => {
    await openCase(stripeFeeCase());
    expect(screen.getByText('O Stripe cobrou uma tarifa diferente no cartão')).toBeTruthy();
    expect(
      screen.getByText(/^Cobrou R\$\s21,40 em 2 pagamentos; pela configuração seriam R\$\s19,10/)
    ).toBeTruthy();
    expect(screen.getByText(/termina sozinho quando a conferência do dia/)).toBeTruthy();
  });
});
