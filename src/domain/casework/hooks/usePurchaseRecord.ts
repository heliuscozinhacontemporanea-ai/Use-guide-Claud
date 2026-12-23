import { useCallback, useEffect, useState } from 'react';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import { openPurchaseRecordUseCase } from '../application/usecases/openPurchaseRecordUseCase';
import type { PurchaseRecord, PurchaseRef, RecordReadReason } from '../types/casework';
import { oncePending } from '../utils/oncePending';
import { useReloadOnChange } from './useReloadOnChange';

/** Ficha da compra: uma leitura ao abrir, e outra se uma ação mudou a venda com a ficha aberta. */
export function usePurchaseRecord(
  { type, id }: PurchaseRef,
  reason?: RecordReadReason
): { record: PurchaseRecord | null; error: string | null; retry: () => void } {
  const [record, setRecord] = useState<PurchaseRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    setError(null);
    oncePending(`record:${type}:${id}`, () => openPurchaseRecordUseCase({ type, id }, reason)).then(
      setRecord,
      (failure: unknown) => setError(stableErrorCode(failure))
    );
  }, [type, id, reason]);
  useEffect(load, [load]);
  useReloadOnChange(load);
  return { record, error: record ? null : error, retry: load };
}
