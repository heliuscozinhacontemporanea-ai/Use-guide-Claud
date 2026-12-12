import { useCallback, useEffect, useState } from 'react';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import { applyStaffEmailVerificationUseCase } from '../application/usecases/applyStaffEmailVerificationUseCase';
import { checkStaffPasswordResetUseCase } from '../application/usecases/checkStaffPasswordResetUseCase';
import type { StaffActionLink } from '../types/staffSession';
import {
  type StaffActionFailure,
  type StaffActionMode,
  staffActionFailure,
} from '../utils/staffActionLink';

/** O que a página de ação mostra agora (CA1 a CA3b, ou o aviso para tentar de novo). */
export type StaffActionView =
  | { kind: 'checking' }
  | { kind: 'emailConfirmed' }
  | { kind: 'newPassword'; email: string; link: StaffActionLink }
  | { kind: 'passwordSaved'; email: string }
  | { kind: 'passwordLinkInvalid' }
  | { kind: 'emailLinkInvalid' }
  | { kind: 'retry'; code: string };

/**
 * O código de confirmação vale uma vez: o StrictMode monta a tela duas vezes e as duas esperam o mesmo
 * pedido. Se falhar, sai daqui, e o "Tentar de novo" pede outra vez.
 */
const applying = new Map<string, Promise<void>>();

function applyOnce(link: StaffActionLink): Promise<void> {
  let pending = applying.get(link.code);
  if (!pending) {
    pending = applyStaffEmailVerificationUseCase(link);
    applying.set(link.code, pending);
    pending.catch(() => applying.delete(link.code));
  }
  return pending;
}

function failureView(failure: StaffActionFailure, code: string): StaffActionView {
  return failure === 'retry' ? { kind: 'retry', code } : { kind: failure };
}

/** Usa o link assim que a página abre; tentar de novo é montar a tela outra vez (`key`). */
export function useStaffAccountAction(mode: StaffActionMode | null, link: StaffActionLink | null) {
  const [view, setView] = useState<StaffActionView>(() =>
    link ? { kind: 'checking' } : failureView(staffActionFailure(mode, 'LINK_INVALID'), '')
  );
  const code = link?.code;
  const tenantId = link?.tenantId ?? null;

  useEffect(() => {
    if (!mode || !code) return;
    const current = { code, tenantId };
    let active = true;
    const run = async (): Promise<StaffActionView> => {
      try {
        if (mode === 'verifyEmail') {
          await applyOnce(current);
          return { kind: 'emailConfirmed' };
        }
        return {
          kind: 'newPassword',
          email: await checkStaffPasswordResetUseCase(current),
          link: current,
        };
      } catch (error) {
        const failed = stableErrorCode(error);
        return failureView(staffActionFailure(mode, failed), failed);
      }
    };
    void run().then((next) => {
      if (active) setView(next);
    });
    return () => {
      active = false;
    };
  }, [mode, code, tenantId]);

  /** O link deixou de valer no meio (ex.: usado em outra aba antes de salvar a senha). */
  const showFailure = useCallback(
    (failure: Exclude<StaffActionFailure, 'retry'>) => setView({ kind: failure }),
    []
  );
  const showSaved = useCallback((email: string) => setView({ kind: 'passwordSaved', email }), []);

  return { view, showFailure, showSaved };
}
