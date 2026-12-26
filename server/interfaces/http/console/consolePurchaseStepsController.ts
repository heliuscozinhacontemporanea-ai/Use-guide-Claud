import { getPurchaseFunnelUseCase, type PurchaseStepCounts } from '../../../domain/insights';
import { handleStaff, parse } from './consoleHttp';
import { purchaseStepsQuerySchema } from './schemas/consoleSchemas';

const countsView = ({ chosen, reserved, paymentOpened, paid }: PurchaseStepCounts) => ({
  chosen,
  reserved,
  paymentOpened,
  paid,
});

/** Compras por etapa (D57): só quantidades, sem anúncio, comprador nem valor. */
export const ConsolePurchaseStepsController = {
  read: handleStaff('purchaseSteps', 200, async (_actor, req) => {
    const { days } = parse(purchaseStepsQuerySchema, req.query);
    const { tickets, bookings } = await getPurchaseFunnelUseCase(days);
    return { tickets: countsView(tickets), bookings: countsView(bookings) };
  }),
};
