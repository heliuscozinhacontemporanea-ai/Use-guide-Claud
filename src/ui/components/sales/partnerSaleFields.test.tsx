import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { TranslatedTextView } from '../../../shared/utils/localizedText';
import { TEST_FEES } from '../../../test/platformFees';

const fees = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));
vi.mock('../../../shared/hooks/usePlatformFees', () => ({
  usePlatformFees: () => fees.state,
}));

import { PartnerNetCard } from './PartnerNetCard';
import { PartnerNetList } from './PartnerNetList';
import { SaleDetailsField } from './SaleDetailsField';
import { ServiceFeeModeField } from './ServiceFeeModeField';

const TICKET = { family: 'tickets', mode: 'pass_to_buyer' } as const;
const ABSORBED = { family: 'tickets', mode: 'absorb' } as const;
const plain = (element: HTMLElement) => element.textContent?.replace(/\s/g, ' ');

beforeEach(async () => {
  await i18n.changeLanguage('pt-BR');
  fees.state = { data: TEST_FEES, loading: false, error: null, retry: vi.fn() };
});

describe('quanto o parceiro recebe (D57)', () => {
  it('taxa do comprador: o parceiro recebe o preço inteiro', () => {
    const { container } = render(
      <PartnerNetCard title="Você recebe por ingresso" priceMinor={10_000} sale={TICKET} />
    );
    expect(plain(container)).toBe(
      'Você recebe por ingressoR$ 100,00PreçoR$ 100,00Taxa, paga pelo compradorR$ 10,00' +
        'O comprador paga no PixR$ 111,33O comprador paga no cartãoR$ 114,98'
    );
  });

  it('taxa assumida: sai do que ele recebe, e o comprador paga menos', () => {
    const { container } = render(
      <PartnerNetCard title="Você recebe por ingresso" priceMinor={3_000} sale={ABSORBED} />
    );
    expect(plain(container)).toBe(
      'Você recebe por ingressoR$ 25,00PreçoR$ 30,00Taxa, paga por você− R$ 5,00' +
        'O comprador paga no PixR$ 30,37O comprador paga no cartãoR$ 31,66'
    );
  });

  it('abaixo de R$ 10,00 não dá para assumir a taxa: diz o mínimo em vez da conta', () => {
    const { container } = render(
      <PartnerNetCard title="Você recebe por ingresso" priceMinor={999} sale={ABSORBED} />
    );
    expect(plain(container)).toBe('O preço precisa ser de R$ 10,00 ou mais');
  });

  it('na lista, só o preço abaixo do mínimo tem o aviso', () => {
    render(
      <PartnerNetList
        title="Você recebe por ingresso"
        prices={[
          { id: 'a', name: 'Pista', priceMinor: 900 },
          { id: 'b', name: 'Camarote', priceMinor: 10_000 },
        ]}
        sale={ABSORBED}
      />
    );
    const [pista, camarote] = screen.getAllByRole('listitem');
    expect(plain(pista as HTMLElement)).toContain('O preço precisa ser de R$ 10,00 ou mais');
    expect(plain(camarote as HTMLElement)).toContain('R$ 90,00');
    expect(plain(camarote as HTMLElement)).not.toContain('ou mais');
  });
});

describe('ServiceFeeModeField', () => {
  it('escolhe quem paga, com a tabela do dia escrita', () => {
    const onChange = vi.fn();
    const { container } = render(
      <ServiceFeeModeField
        name="modo"
        family="services"
        value="pass_to_buyer"
        onChange={onChange}
      />
    );
    expect(plain(container)).toContain(
      'R$ 5,00 por pessoa, grupo ou veículo de até R$ 49,99, ou 15% a partir de R$ 50,00.'
    );
    expect(screen.getByRole('radio', { name: /O comprador/ })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: /^Você/ }));
    expect(onChange).toHaveBeenCalledWith('absorb');
  });
});

describe('SaleDetailsField', () => {
  const saved: TranslatedTextView = {
    source: { locale: 'pt-BR', text: 'Bebida', hash: 'h' },
    translations: { en: { text: 'Drink', sourceHash: 'h' } },
  };

  it('conta as letras e liga o erro ao campo', () => {
    render(
      <SaleDetailsField
        label="Detalhes"
        value="Bebida"
        onChange={vi.fn()}
        error="Tire o telefone"
      />
    );
    const field = screen.getByRole('textbox', { name: 'Detalhes' });
    expect(field).toHaveAttribute('maxlength', '500');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(/Tire o telefone.*6 de 500/);
    expect(screen.getByRole('alert')).toHaveTextContent('Tire o telefone');
  });

  it('quem edita a tradução é avisado de que ela vira o original', async () => {
    const field = <SaleDetailsField label="Details" value="" onChange={vi.fn()} saved={saved} />;
    const { rerender } = render(field);
    expect(screen.queryByText(i18n.t('salesPolicy.details.translation'))).toBeNull();
    await i18n.changeLanguage('en');
    rerender(field);
    expect(screen.getByText(i18n.t('salesPolicy.details.translation'))).toBeTruthy();
    await i18n.changeLanguage('fr');
    rerender(field);
    expect(screen.getByText(/C’est le texte original/)).toBeTruthy();
  });
});
