import { describe, expect, it } from 'vitest';
import type * as server from '../../../../server/domain/ticketing/types/ticketingTypes';
import type * as app from './ticketing';

/**
 * O app repete os tipos do servidor. Uma situação que só um dos lados conhece quebrava a tela ou
 * mostrava o texto errado; aqui a diferença quebra o `npm run typecheck`.
 */
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Covers<ServerShape, AppShape> = ServerShape extends AppShape ? true : false;

describe('tipos de ingressos iguais aos do servidor', () => {
  it('situações de pedido, ingresso e reembolso', () => {
    const order: Same<app.TicketOrderStatus, server.TicketOrderStatus> = true;
    const ticket: Same<app.TicketStatus, server.TicketStatus> = true;
    const refund: Same<app.RefundStatus, server.RefundStatus> = true;
    const type: Same<app.TicketTypeStatus, server.TicketTypeStatus> = true;
    const sale: Same<
      app.PublicTicketTypeProjection['status'],
      server.PublicTicketTypeProjection['status']
    > = true;
    expect([order, ticket, refund, type, sale]).not.toContain(false);
  });

  it('o resumo de vendas do servidor tem todos os números que a tela mostra', () => {
    const analytics: Covers<server.EventSalesAnalytics, app.EventSalesAnalytics> = true;
    expect(analytics).toBe(true);
  });
});
