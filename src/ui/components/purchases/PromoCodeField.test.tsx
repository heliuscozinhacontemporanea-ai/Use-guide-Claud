import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PromoCodeState } from '../../../shared/hooks/usePromoCode';
import { i18n } from '../../../shared/i18n';
import { PromoCodeField } from './PromoCodeField';

const promo = (over: Partial<PromoCodeState> = {}): PromoCodeState => ({
  text: '',
  quote: null,
  error: null,
  checking: false,
  applied: null,
  setText: vi.fn(),
  apply: vi.fn(async () => true),
  remove: vi.fn(),
  refuse: vi.fn(),
  settle: vi.fn(async () => true),
  ...over,
});

describe('PromoCodeField (D56)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('fechado numa linha; o toque abre o campo já com o foco, e Enter confere', () => {
    const state = promo({ text: 'DUNA10' });
    render(<PromoCodeField promo={state} copy="tickets" />);
    expect(screen.queryByLabelText('Cupom')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Tenho um cupom' }));
    const field = screen.getByLabelText('Cupom');
    expect(document.activeElement).toBe(field);
    fireEvent.keyDown(field, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(state.apply).toHaveBeenCalledTimes(2);
  });

  it('aplicado: diz quanto tira e deixa tirar', () => {
    const state = promo({
      text: 'DUNA10',
      applied: { code: 'DUNA10', percentage: 10 },
      quote: {
        subtotalMinor: 16000,
        discountMinor: 1600,
        serviceFeeMinor: 1440,
        totalMinor: 15840,
        promo: null,
      },
    });
    render(<PromoCodeField promo={state} copy="tickets" />);
    expect(screen.getByText('10% nos ingressos')).toBeTruthy();
    expect(screen.getByText(/− R\$\s16,00/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tirar o cupom DUNA10' }));
    expect(state.remove).toHaveBeenCalled();
  });

  it.each([
    ['PROMO_EXPIRED', 'Este cupom já encerrou.'],
    ['PROMO_NOT_FOR_CHOICE', 'Este cupom não dá desconto no que você escolheu.'],
    ['INTERNAL_ERROR', 'Não foi possível conferir o cupom. Tente de novo.'],
  ])('recusado com %s: o motivo aparece no próprio campo', (error, text) => {
    render(<PromoCodeField promo={promo({ text: 'VERAO', error })} copy="booking" />);
    const field = screen.getByLabelText('Cupom');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(text);
  });
});
