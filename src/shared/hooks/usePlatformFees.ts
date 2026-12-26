import { readApiData } from '../infrastructure/firebase/apiResponse';
import { firebaseApiFetch } from '../infrastructure/firebase/firebaseApiFetch';
import type { PlatformFees } from '../utils/platformFees';
import {
  createSharedResource,
  type SharedResourceState,
  useSharedResource,
} from './sharedResource';

/** O mesmo tempo do cache da resposta. */
const MAX_AGE_MS = 5 * 60_000;

const feesResource = createSharedResource<PlatformFees>(
  async () => readApiData<PlatformFees>(await firebaseApiFetch('/api/fees')),
  MAX_AGE_MS
);

/** Tabela de taxas do dia (D57), uma leitura para todos os preços da tela. */
export function usePlatformFees(): SharedResourceState<PlatformFees> {
  return useSharedResource(feesResource, 'fees');
}
