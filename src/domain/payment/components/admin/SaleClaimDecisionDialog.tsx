import { AlertCircle, Loader2 } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDay } from '../../../../shared/utils/businessDateTime';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { Dialog } from '../../../../ui/components/Dialog';
import { Switch } from '../../../../ui/components/Switch';
import { BUTTON_PRIMARY, INPUT } from '../../../../ui/styles/controls';
import { decideSaleClaimUseCase } from '../../application/usecases/decideSaleClaimUseCase';
import type { AdminSaleClaim, SaleClaimOutcome } from '../../types/adminFinance';
import { adminFinanceErrorKey, errorCodeOf } from '../../utils/adminFinanceErrors';

const OUTCOMES: SaleClaimOutcome[] = ['release', 'refund_full', 'refund_partial'];

const OPTION =
  'press min-h-14 px-4 py-2.5 rounded-card bg-sheet-card border border-sheet-card-line flex items-center gap-3 text-body text-ink cursor-pointer has-[:checked]:bg-accent-soft has-[:checked]:ring-1 has-[:checked]:ring-accent-line focus-within:ring-2 focus-within:ring-teal-400/50';

/** Decisão do admin (D16, 2A); o backend recalcula os valores e confere a multa. */
export function SaleClaimDecisionDialog({
  claim,
  onClose,
  onDecided,
  renderEvidence,
}: {
  claim: AdminSaleClaim | null;
  onClose: () => void;
  onDecided: (message: string) => void;
  /** Slot da composição para as provas do serviço (D20). */
  renderEvidence?: (claim: AdminSaleClaim) => ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [outcome, setOutcome] = useState<SaleClaimOutcome | null>(null);
  const [partialMinor, setPartialMinor] = useState(0);
  const [chargePenalty, setChargePenalty] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const money = (value: number) => formatMoneyMinor(value, i18n.language);
  // A multa do cancelamento silencioso só vale quando o serviço não aconteceu (D16).
  const penaltyAllowed = claim?.reason === 'did_not_happen' && outcome === 'refund_full';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!claim) return;
    if (!outcome) return setError(t('adminFinance.claims.outcomeRequired'));
    if (
      outcome === 'refund_partial' &&
      (partialMinor <= 0 || partialMinor > claim.maxPartialRefundMinor)
    ) {
      return setError(
        t('adminFinance.claims.partialInvalid', { max: money(claim.maxPartialRefundMinor) })
      );
    }
    setSending(true);
    setError(null);
    try {
      await decideSaleClaimUseCase(claim.id, {
        outcome,
        ...(outcome === 'refund_partial' ? { amountMinor: partialMinor } : {}),
        ...(penaltyAllowed && chargePenalty ? { chargePenalty: true } : {}),
      });
      onDecided(t(`adminFinance.claims.decided.${outcome}`));
    } catch (err) {
      setError(t(adminFinanceErrorKey(errorCodeOf(err))));
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog
      size="full"
      open={claim !== null}
      onOpenChange={(open) => !open && onClose()}
      title={claim?.title ?? t('adminFinance.claims.decideTitle')}
      description={
        claim
          ? [claim.sellerName ?? t('adminFinance.unknownSeller'), claim.maskedDocument]
              .filter(Boolean)
              .join(' · ')
          : undefined
      }
    >
      {claim && (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="p-4 rounded-card bg-sheet-card border border-sheet-card-line space-y-1.5">
            <p className="text-meta font-semibold text-warn flex items-center gap-1.5">
              <AlertCircle size={15} aria-hidden="true" />
              {t(`saleClaims.reason.${claim.reason}`)}
            </p>
            {claim.details && (
              <p className="text-body text-ink whitespace-pre-line break-words">
                “{claim.details}”
              </p>
            )}
            <p className="text-caption text-ink-muted">
              {t('adminFinance.claims.meta', {
                opened: formatBusinessDay(claim.openedAt, i18n.language),
                paid: money(claim.grossMinor),
              })}
              {claim.serviceEndsAt &&
                ` · ${t('adminFinance.claims.metaEnd', {
                  date: formatBusinessDay(claim.serviceEndsAt, i18n.language),
                })}`}
            </p>
          </div>
          {renderEvidence?.(claim)}
          <p className="text-caption text-ink-muted">
            {t('adminFinance.claims.decideDescription')}
          </p>
          <fieldset className="space-y-2">
            <legend className="text-caption font-bold text-ink mb-1.5">
              {t('adminFinance.claims.outcomeLabel')}
            </legend>
            {OUTCOMES.map((value) => (
              <label key={value} className={OPTION}>
                <input
                  type="radio"
                  name={`${id}-outcome`}
                  value={value}
                  checked={outcome === value}
                  onChange={() => {
                    setOutcome(value);
                    setError(null);
                  }}
                  className="w-4 h-4 shrink-0 accent-accent"
                />
                <span className="space-y-0.5">
                  <span className="block font-semibold">
                    {t(`adminFinance.claims.outcome.${value}`, {
                      amount: money(claim.refundableMinor),
                    })}
                  </span>
                  <span className="block text-meta text-ink-muted">
                    {t(`adminFinance.claims.outcomeHint.${value}`, {
                      max: money(claim.maxPartialRefundMinor),
                    })}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          {outcome === 'refund_partial' && (
            <div className="space-y-1.5">
              <label htmlFor={`${id}-amount`} className="text-caption font-bold text-ink">
                {t('adminFinance.claims.partialLabel')}
              </label>
              <input
                id={`${id}-amount`}
                inputMode="numeric"
                value={partialMinor > 0 ? money(partialMinor) : ''}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, '').slice(0, 9);
                  setPartialMinor(digits ? Number.parseInt(digits, 10) : 0);
                }}
                className={INPUT}
              />
            </div>
          )}
          {penaltyAllowed && (
            // Interruptor do design system (DESIGN.md §7), no lugar da cópia com cor fixa.
            <div className="min-h-14 px-4 py-2.5 rounded-card bg-sheet-card border border-sheet-card-line flex items-center justify-between gap-3">
              <span className="space-y-0.5">
                <span id={`${id}-penalty`} className="block text-body font-semibold text-ink">
                  {t('adminFinance.claims.penaltyLabel')}
                </span>
                <span id={`${id}-penalty-hint`} className="block text-meta text-ink-muted">
                  {t('adminFinance.claims.penaltyHint')}
                </span>
              </span>
              <Switch
                checked={chargePenalty}
                onChange={setChargePenalty}
                labelledBy={`${id}-penalty`}
                describedBy={`${id}-penalty-hint`}
              />
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="p-3 rounded-xl bg-danger-soft border border-danger-line text-caption text-danger"
            >
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={sending}
            className={`${BUTTON_PRIMARY} w-full min-h-12 text-body flex items-center justify-center gap-2`}
          >
            {sending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {t(sending ? 'adminFinance.sending' : 'adminFinance.claims.submit')}
          </button>
        </form>
      )}
    </Dialog>
  );
}
