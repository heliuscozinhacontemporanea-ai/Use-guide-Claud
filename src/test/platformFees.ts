import type { SharedResourceState } from '../shared/hooks/sharedResource';
import type { PlatformFees } from '../shared/utils/platformFees';

/** Tabela de taxas da D57 para testes, igual à do `.env.example`. */
export const TEST_FEES: PlatformFees = {
  unitFeeMinor: 500,
  percentFromMinor: 5_000,
  ticketsBps: 1_000,
  servicesBps: 1_500,
  absorbMinPriceMinor: 1_000,
  transaction: { pixBps: 119, cardBps: 399, cardFixedMinor: 39, foreignCardBps: 200 },
};

/** No lugar de `usePlatformFees`: a tabela já lida. */
export const testPlatformFees = (): SharedResourceState<PlatformFees> => ({
  data: TEST_FEES,
  loading: false,
  error: null,
  retry: () => undefined,
});
