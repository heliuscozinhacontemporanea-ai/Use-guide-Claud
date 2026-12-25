import type { Translate } from '../../../shared/i18n/translate';
import type { RefundRecoveryDesk } from '../types/casework';

/** "E-mail a***@exemplo.com": a chave sempre coberta (AGENTS.md §7.6). */
export function pixKeyText(
  { kind, masked }: NonNullable<RefundRecoveryDesk['pixKey']>,
  t: Translate
): string {
  return t('casework.recovery.keyWithKind', {
    kind: t(`casework.recovery.keyKinds.${kind}`),
    key: masked,
  });
}

/** "4:48", para o tempo que falta de a chave sumir. */
export function clockText(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
