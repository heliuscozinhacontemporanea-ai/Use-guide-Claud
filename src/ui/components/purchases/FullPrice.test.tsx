import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { TEST_FEES } from '../../../test/platformFees';

const fees = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));
vi.mock('../../../shared/hooks/usePlatformFees', () => ({
  usePlatformFees: () => fees.state,
}));

import { useBuyerPrice } from '../../../shared/hooks/useBuyerPrice';
import { ChoiceTotals } from './ChoiceTotals';
import { FullPrice } from './FullPrice';

const LOT = [{ priceMinor: 8_000, quantity: 1 }];
const SALE = { family: 'tickets', mode: 'pass_to_buyer' } as const;
const retry = vi.fn();
const daysAhead = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

describe('preço com todas as taxas (D57)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    retry.mockClear();
    fees.state = { data: TEST_FEES, loading: false, error: null, retry };
  });

  it('em português o Pix vai em destaque, com quanto é de taxas, e o cartão embaixo', () => {
    const { container } = render(<FullPrice units={LOT} sale={SALE} />);
    expect(container.textContent).toMatch(
      /^R\$\s89,06 no Pix.*inclui R\$\s9,06 de taxas.*R\$\s92,07 no cartão$/
    );
  });

  it('em inglês o cartão vem primeiro', async () => {
    await i18n.changeLanguage('en');
    const { container } = render(<FullPrice units={LOT} sale={SALE} />);
    expect(container.textContent).toMatch(/^R\$92\.07.*R\$89\.06/);
  });

  it('com a taxa assumida pelo parceiro, só entra a de transação', () => {
    const { container } = render(<FullPrice units={LOT} sale={{ ...SALE, mode: 'absorb' }} />);
    expect(container.textContent).toMatch(/^R\$\s80,97 no Pix.*inclui R\$\s0,97 de taxas/);
  });

  it('serviço a mais de 80 dias só mostra o cartão', () => {
    const { container } = render(
      <FullPrice units={LOT} sale={SALE} serviceStartsAt={daysAhead(81)} />
    );
    expect(container.textContent).toMatch(/^R\$\s92,07 no cartão/);
    expect(container.textContent).not.toContain('Pix');
  });

  it('sem a tabela de taxas, o app não mostra um preço menor: avisa e deixa tentar de novo', () => {
    fees.state = { data: null, loading: false, error: 'NETWORK', retry };
    const { container } = render(<FullPrice units={LOT} sale={SALE} />);
    expect(screen.getByRole('alert').textContent).toContain('Não foi possível carregar o preço.');
    expect(container.textContent).not.toContain('R$');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(retry).toHaveBeenCalled();
  });

  it('enquanto a tabela carrega, o leitor de tela sabe', () => {
    fees.state = { data: null, loading: true, error: null, retry };
    render(<FullPrice units={LOT} sale={SALE} />);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando o preço…');
  });
});

function Choice({ withPromo = false }) {
  const quote = {
    subtotalMinor: 16_000,
    discountMinor: 1_600,
    serviceFeeMinor: 1_440,
    totalMinor: 15_840,
    promo: { code: 'LUAU10', percentage: 10 },
  };
  const state = useBuyerPrice({
    units: [{ priceMinor: 8_000, quantity: 2 }],
    sale: SALE,
    quote: withPromo ? quote : null,
  });
  return (
    <ChoiceTotals
      label="2 ingressos"
      state={state}
      promo={withPromo ? { quote, code: 'LUAU10' } : null}
    />
  );
}

describe('ChoiceTotals: a conta antes de pagar (D57)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    fees.state = { data: TEST_FEES, loading: false, error: null, retry };
  });

  it('preço, taxa de serviço, taxa de transação e total no Pix; o cartão embaixo', () => {
    const { container } = render(<Choice />);
    expect(container.textContent).toMatch(
      /2 ingressosR\$\s160,00Taxa de serviçoR\$\s16,00Taxa de transação no PixR\$\s2,12TotalR\$\s178,12ou R\$\s183,73 no cartão/
    );
  });

  it('com cupom, a conta é a do servidor e as taxas caem junto', () => {
    const { container } = render(<Choice withPromo />);
    expect(container.textContent).toMatch(
      /2 ingressosR\$\s160,00Cupom LUAU10−\s?R\$\s16,00Taxa de serviçoR\$\s14,40.*TotalR\$\s160,31/
    );
  });
});
