import { Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CopyableValue } from '../../../../ui/components/CopyableValue';
import { BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import type { RefundRecoveryDesk, RevealedPixKey } from '../../types/casework';
import { clockText } from '../../utils/recoveryText';

/** A chave Pix de quem recebe: coberta até a pessoa pedir para ver, e de novo quando o tempo acaba. */
export function PixKeyCard({
  masked,
  pixKey,
  secondsLeft,
  busy,
  onShow,
}: {
  masked: NonNullable<RefundRecoveryDesk['pixKey']>;
  pixKey: RevealedPixKey | null;
  secondsLeft: number;
  busy: boolean;
  onShow: () => void;
}) {
  const { t } = useTranslation();
  const kind = t(`casework.recovery.keyKinds.${masked.kind}`);
  return (
    <section className="mt-4 rounded-card border border-line bg-surface p-4">
      <h3 className="text-meta text-ink-muted">{t('casework.pixPay.key', { kind })}</h3>
      {pixKey ? (
        <>
          <CopyableValue
            value={pixKey.value}
            copyLabel={t('casework.pixPay.copy', { number: pixKey.value })}
            copiedLabel={t('casework.pixPay.copied')}
            className="mt-2"
          />
          <p className="mt-3 flex items-start gap-2 text-meta text-ink-muted tabular-nums">
            <Eye size={16} aria-hidden="true" className="mt-px shrink-0" />
            {t('casework.pixPay.countdown', { time: clockText(secondsLeft) })}
          </p>
        </>
      ) : (
        <>
          <p className="mt-1 text-body font-semibold text-ink break-words">{masked.masked}</p>
          <button
            type="button"
            disabled={busy}
            onClick={onShow}
            className={`${BUTTON_SECONDARY} mt-3 w-full text-body`}
          >
            {t('casework.pixPay.show')}
          </button>
          <p className="mt-2 text-meta text-ink-muted">{t('casework.pixPay.showHint')}</p>
        </>
      )}
    </section>
  );
}
