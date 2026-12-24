import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import type { GateCheckInResult } from '../types/ticketing';
import { verifyAndConsumeOfflineQrToken } from '../utils/offlineTicketVerifier';
import { ticketErrorText } from '../utils/ticketErrorText';

export interface GateResult {
  tone: 'success' | 'warn' | 'danger';
  message: string;
  /** Nome e tipo do ingresso, em destaque na tela verde do modo portaria. */
  detail?: string;
  /** Compra contestada no banco: a tela diz "Não liberar" e o que a pessoa pode fazer. */
  hold?: { headline: string; hint: string };
}

type GateInput = { qrToken: string } | { code: string };

// `fetch` sem rede rejeita com TypeError; erro do servidor chega como `ApiRequestError` com o código.
function isNetworkFailure(error: unknown): boolean {
  return !navigator.onLine || error instanceof TypeError;
}

/**
 * Portaria do evento: QR ou código de 8 caracteres com internet; sem internet, só o QR, conferido
 * pela assinatura no aparelho. O código nunca vale sem internet (D20, §7.7).
 */
export function useTicketGate({
  occurrenceId,
  performCheckIn,
  onOfflineRecorded,
}: {
  occurrenceId: string;
  performCheckIn: (occurrenceId: string, input: GateInput) => Promise<GateCheckInResult>;
  onOfflineRecorded: () => Promise<void> | void;
}) {
  const { t, i18n } = useTranslation();
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<GateResult | null>(null);

  const offline = useCallback(
    async (input: GateInput): Promise<GateResult> => {
      if (!('qrToken' in input)) {
        return { tone: 'warn', message: t('ticketGate.codeNeedsInternet') };
      }
      const verified = await verifyAndConsumeOfflineQrToken({
        rawToken: input.qrToken,
        occurrenceId,
      });
      if (!verified.valid) {
        return { tone: 'danger', message: t(`ticketGate.offline.${verified.reason}`) };
      }
      await onOfflineRecorded();
      return { tone: 'success', message: t('ticketGate.offlineSaved') };
    },
    [occurrenceId, onOfflineRecorded, t]
  );

  // Resultado de uma leitura, sem tocar no estado: o modo portaria mostra em tela cheia (D21).
  const evaluate = useCallback(
    async (input: GateInput): Promise<GateResult> => {
      try {
        const { ticket } = await performCheckIn(occurrenceId, input);
        const name = ticket.holderName || t('ticketGate.holderFallback');
        // Na portaria a cortesia aparece como "Convidado" junto do nome (D27).
        const type = ticket.courtesyId
          ? t('courtesy.gate.guest')
          : ticket.ticketTypeSnapshot?.name || t('ticketCheckout.issued.defaultType');
        return {
          tone: 'success',
          message: t('ticketGate.success', { name, type }),
          detail: `${name} · ${type}`,
        };
      } catch (error: unknown) {
        if (isNetworkFailure(error)) return offline(input);
        return {
          tone: 'danger',
          message: ticketErrorText(error, t('ticketGate.failed'), i18n.language),
          ...(stableErrorCode(error) === 'TICKET_DISPUTED'
            ? { hold: { headline: t('gateMode.hold'), hint: t('gateMode.disputedTicketHint') } }
            : {}),
        };
      }
    },
    [i18n.language, occurrenceId, offline, performCheckIn, t]
  );

  const submit = useCallback(
    async (input: GateInput): Promise<boolean> => {
      if (!occurrenceId) return false;
      setSending(true);
      setResult(null);
      try {
        const outcome = await evaluate(input);
        setResult(outcome);
        return outcome.tone === 'success';
      } finally {
        setSending(false);
      }
    },
    [evaluate, occurrenceId]
  );

  return { submit, evaluate, sending, result };
}
