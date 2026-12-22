import { describe, expect, it } from 'vitest';
import type { PublicTicketTypeProjection } from '../types/ticketing';
import { availableQuantities, changedQuantities } from './ticketQuantities';

const lot = (over: Partial<PublicTicketTypeProjection> = {}) =>
  ({
    id: 'a',
    status: 'on_sale',
    availableQuantity: 10,
    minPerOrder: 1,
    maxPerOrder: 6,
    ...over,
  }) as PublicTicketTypeProjection;

describe('availableQuantities', () => {
  it('baixa a escolha para o que sobrou e tira o que esgotou', () => {
    expect(availableQuantities({ a: 5 }, [lot({ availableQuantity: 3 })])).toEqual({ a: 3 });
    expect(
      availableQuantities({ a: 5 }, [lot({ status: 'sold_out', availableQuantity: 0 })])
    ).toEqual({ a: 0 });
  });

  it('tira a escolha quando sobrou menos que o mínimo por pedido', () => {
    expect(availableQuantities({ a: 4 }, [lot({ availableQuantity: 1, minPerOrder: 2 })])).toEqual({
      a: 0,
    });
  });

  it('esquece ingresso que saiu da lista', () => {
    expect(availableQuantities({ a: 2, antigo: 3 }, [lot()])).toEqual({ a: 2 });
  });
});

describe('changedQuantities', () => {
  it('soma e tira um por toque, sem ficar negativo', () => {
    expect(changedQuantities({ a: 1 }, lot(), 1, 5)).toEqual({ a: 2 });
    expect(changedQuantities({ a: 0 }, lot(), -1, 5)).toEqual({ a: 0 });
  });

  it('para no máximo por pedido, no estoque e no limite por pessoa', () => {
    expect(changedQuantities({ a: 6 }, lot(), 1, 9)).toEqual({ a: 6 });
    expect(changedQuantities({ a: 2 }, lot({ availableQuantity: 2 }), 1, 9)).toEqual({ a: 2 });
    expect(changedQuantities({ a: 1, b: 4 }, lot(), 1, 5)).toEqual({ a: 1, b: 4 });
  });

  it('o primeiro toque vai ao mínimo, e tirar abaixo dele zera', () => {
    const duo = lot({ minPerOrder: 2 });
    expect(changedQuantities({}, duo, 1, 5)).toEqual({ a: 2 });
    expect(changedQuantities({ a: 2 }, duo, -1, 5)).toEqual({ a: 0 });
  });

  it('não escolhe uma quantidade que o servidor recusaria quando o mínimo não cabe', () => {
    expect(changedQuantities({ b: 4 }, lot({ minPerOrder: 2 }), 1, 5)).toEqual({ a: 0, b: 4 });
  });
});
