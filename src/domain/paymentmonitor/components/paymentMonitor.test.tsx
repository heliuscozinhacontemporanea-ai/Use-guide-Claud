import { act, fireEvent, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../shared/i18n/consoleI18n';
import { PushStack } from '../../../ui/layouts/stack/PushStack';
import type { InMemoryPaymentMonitorApi } from '../adapters/inMemoryPaymentMonitorApi';

const fakes = vi.hoisted(() => ({ api: null as unknown as InMemoryPaymentMonitorApi }));
vi.mock('../factory', () => ({ getPaymentMonitorApi: () => fakes.api }));

const { InMemoryPaymentMonitorApi: Api } = await import('../adapters/inMemoryPaymentMonitorApi');
const { PaymentChecksContent } = await import('./PaymentChecksContent');
const { StripeWatchContent } = await import('./StripeWatchContent');
const { usePaymentMonitorConsoleStack } = await import('./usePaymentMonitorConsoleStack');
const { paymentMonitorPages } = await import('./paymentMonitorPages');

const onOpenCase = vi.fn();
const NOW = new Date('2026-12-24T13:32:00.000Z');

function Tool({ children }: { children: React.ReactNode }) {
  const stack = usePaymentMonitorConsoleStack();
  return (
    <PushStack
      backLabel="Voltar"
      onBack={stack.back}
      entries={[
        {
          key: 'tool',
          navBar: false,
          bare: true,
          render: () => children,
        },
        ...stack.entries,
      ]}
    />
  );
}
const System = () => (
  <Tool>
    <StripeWatchContent wide={false} onOpenCase={onOpenCase} />
  </Tool>
);
const show = async (tool: React.ReactNode) => {
  await act(async () => {
    render(<I18nextProvider i18n={consoleI18n}>{tool}</I18nextProvider>);
  });
};
const click = async (name: RegExp | string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};

beforeAll(async () => {
  await consoleI18nReady;
});
beforeEach(async () => {
  await consoleI18n.changeLanguage('pt-BR');
  fakes.api = new Api();
  onOpenCase.mockClear();
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
});
afterEach(async () => {
  vi.useRealTimers();
  await act(async () => {
    await paymentMonitorPages.closeAll();
  });
});

describe('Financeiro: conferência com o Stripe (D56, tela 29)', () => {
  const tool = (wide = false) => <PaymentChecksContent wide={wide} onOpenCase={onOpenCase} />;

  it('mostra a de hoje, o que corrigiu sozinha e o caso, que abre com um toque', async () => {
    await show(tool());
    expect(screen.getByText(/^Hoje, 06:10.* · 214 pagamentos$/)).toBeTruthy();
    expect(screen.getByText('1 para ver')).toBeTruthy();
    expect(screen.getByText('pagos sem confirmação no app')).toBeTruthy();
    await click(/Reembolso feito fora do app/);
    expect(onOpenCase).toHaveBeenCalledExactlyOnceWith('case-9');
  });

  it('achado que não é de uma compra aparece sem número (D57)', async () => {
    fakes.api.checks = {
      ...fakes.api.checks,
      cases: [{ id: 'case-3', topic: 'stripe_fees', code: '', amountMinor: 230 }],
    };
    await show(tool());
    expect(screen.getByText('Tarifa do Stripe diferente')).toBeTruthy();
    expect(screen.getByText(/^R\$\s2,30 · a taxa de transação do app não bate/)).toBeTruthy();
  });

  it('os últimos dias, com singular e plural, sem botão que não leva a nada', async () => {
    await show(tool());
    expect(screen.getByText('198 pagamentos · tudo certo')).toBeTruthy();
    expect(screen.getByText('1 pagamento · 1 corrigido · 2 casos')).toBeTruthy();
    // O caso e o caminho para "Compras por etapa": os dias são só leitura.
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('antes de rodar pela primeira vez, diz a hora e não inventa números', async () => {
    fakes.api.checks = { today: null, days: [], cases: [] };
    await show(tool());
    expect(screen.getByText(/Roda todo dia às 6h10 de Brasília/)).toBeTruthy();
    expect(screen.queryByText('Conferidos')).toBeNull();
    expect(screen.queryByText('tudo certo')).toBeNull();
  });

  it('falha ao ler: explica e tenta de novo', async () => {
    fakes.api.failure = new Error('rede');
    await show(tool());
    fakes.api.failure = null;
    await click('Tentar de novo');
    expect(await screen.findByText('1 para ver')).toBeTruthy();
  });
});

describe('Sistema: avisos do Stripe (D56, tela 30)', () => {
  it('tudo chegando: diz quando conferiu, sem alarme', async () => {
    await show(<System />);
    expect(
      screen.getByText(/^Nenhum aviso do Stripe está faltando\. Conferido hoje, 10:30/)
    ).toBeTruthy();
    expect(screen.queryByText('Caso aberto')).toBeNull();
  });

  it('parado: há quanto tempo, quantas compras esperam, o caso e o passo a passo', async () => {
    fakes.api.watch = {
      ...fakes.api.watch,
      lastReceivedAt: '2026-12-24T13:05:00.000Z',
      failuresLastHour: 4,
      waitingPurchases: 3,
      recoveredPurchases: 2,
      alert: { problem: 'silent', since: '2026-12-24T13:07:00.000Z', caseId: 'case-7' },
    };
    await show(<System />);
    expect(screen.getByText('O Stripe não avisa o app há 25 min.')).toBeTruthy();
    expect(screen.getByText(/3 compras pagas ainda não confirmaram/)).toBeTruthy();
    await click(/Caso aberto/);
    expect(onOpenCase).toHaveBeenCalledExactlyOnceWith('case-7');
    await click(/Avisos do Stripe parados/);
    const step = await screen.findByRole('heading', { name: 'Corrija a causa' });
    expect(step.closest('ol')?.children).toHaveLength(4);
  });

  it('app falhando, sem compra à espera: não fala em compra parada', async () => {
    fakes.api.watch = {
      ...fakes.api.watch,
      alert: { problem: 'failing', since: '2026-12-24T11:32:00.000Z', caseId: null },
    };
    await show(<System />);
    expect(screen.getByText('O app falha ao receber os avisos do Stripe há 2 h.')).toBeTruthy();
    expect(screen.getByText(/Nenhuma compra paga está esperando/)).toBeTruthy();
  });

  it('a própria vigia parou: não diz que está tudo bem', async () => {
    fakes.api.watch = { ...fakes.api.watch, checkedAt: '2026-12-24T12:32:00.000Z' };
    await show(<System />);
    expect(screen.getByText('A vigia dos avisos não roda há 1 h.')).toBeTruthy();
    expect(screen.queryByText(/está faltando/)).toBeNull();
  });
});

describe('Financeiro: compras por etapa (D57, protótipo 3)', () => {
  const open = async () => {
    await show(
      <Tool>
        <PaymentChecksContent wide={false} onOpenCase={onOpenCase} />
      </Tool>
    );
    await click(/Compras por etapa/);
    await screen.findByRole('group', { name: 'Período' });
  };

  it('abre de Financeiro e mostra etapas, onde mais param e o total por tipo', async () => {
    await open();
    expect(await screen.findByText('De cada 100 que escolheram, 45 pagaram')).toBeTruthy();
    expect(screen.getByText('144 pararam antes desta etapa (35%)')).toBeTruthy();
    expect(screen.getByText('144 de 412 escolheram e não seguiram')).toBeTruthy();
    expect(screen.getByText('298 escolheram · 141 pagaram')).toBeTruthy();
    expect(screen.getByText('114 escolheram · 46 pagaram')).toBeTruthy();
  });

  it('troca o período; com uma compra só, singular e zero ficam certos', async () => {
    await open();
    await click('30 dias');
    expect(await screen.findByText('De cada 100 que escolheram, ninguém pagou')).toBeTruthy();
    expect(screen.getAllByText('Ninguém parou antes desta etapa')).toHaveLength(2);
    expect(screen.getByText('1 parou antes desta etapa (100%)')).toBeTruthy();
    expect(screen.getByText('1 de 1 abriu o pagamento e não pagou')).toBeTruthy();
    expect(screen.getByText('ninguém escolheu · ninguém pagou')).toBeTruthy();
  });

  it('sem compras no período, diz isso; sem resposta, tenta de novo', async () => {
    await open();
    await click('90 dias');
    expect(await screen.findByText('Nenhuma compra começou neste período.')).toBeTruthy();
    fakes.api.failure = new Error('fora do ar');
    await click('7 dias');
    fakes.api.failure = null;
    await click('Tentar de novo');
    expect(await screen.findByText('De cada 100 que escolheram, 45 pagaram')).toBeTruthy();
  });
});
