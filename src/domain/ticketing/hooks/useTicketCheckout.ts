import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BUYER_TERMS_VERSION } from '../../../shared/constants/legalTerms';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import { openEmailVerificationPromptUseCase, useAuthContext } from '../../auth';
import { createTicketOrderUseCase } from '../application/usecases/createTicketOrderUseCase';
import type { PublicTicketTypeProjection, Ticket, TicketOrder } from '../types/ticketing';
import { readPromoterLink } from '../utils/promoterLinkStorage';
import { ticketErrorText } from '../utils/ticketErrorText';
import { availableQuantities, changedQuantities } from '../utils/ticketQuantities';

export interface IssuedTicketView {
  ticket: Ticket;
  rawQrToken?: string;
  qrDataUrl?: string;
}

export interface HolderDraft {
  name: string;
  email: string;
}

interface UseTicketCheckoutParams {
  occurrenceId: string;
  ticketTypes: PublicTicketTypeProjection[];
  maxTicketsPerUser: number;
  initialBuyer: { name?: string; email?: string };
  reloadTicketTypes: () => Promise<void> | void;
  onRequireLogin?: () => void;
}

async function withQrCodes(
  rawList: Array<{ ticket: Ticket; rawQrToken?: string }>
): Promise<IssuedTicketView[]> {
  return Promise.all(
    rawList.map(async (entry) => {
      // Sem o código da portaria não há QR a mostrar: o ingresso abre no menu, em Ingressos.
      if (!entry.rawQrToken) return entry;
      try {
        const qrDataUrl = await QRCode.toDataURL(entry.rawQrToken, {
          width: 220,
          margin: 1,
        });
        return { ...entry, qrDataUrl };
      } catch {
        return entry;
      }
    })
  );
}

const STOCK_ERRORS = new Set([
  'LOT_SOLD_OUT',
  'LOT_NOT_ON_SALE',
  'LOT_NOT_FOUND',
  'NOT_ENOUGH_TICKETS',
]);
const PROMO_ERRORS = [
  'PROMO_INVALID',
  'PROMO_NOT_STARTED',
  'PROMO_EXPIRED',
  'PROMO_EXHAUSTED',
  'PROMO_ALREADY_USED',
] as const;
type PromoError = (typeof PROMO_ERRORS)[number];
const isPromoError = (code: string): code is PromoError =>
  (PROMO_ERRORS as readonly string[]).includes(code);

/** Seleção e reserva de ingressos de uma data. */
export function useTicketCheckout({
  occurrenceId,
  ticketTypes,
  maxTicketsPerUser,
  initialBuyer,
  reloadTicketTypes,
  onRequireLogin,
}: UseTicketCheckoutParams) {
  const { t, i18n } = useTranslation();
  const { user } = useAuthContext();
  const [chosenQuantities, setQuantities] = useState<Record<string, number>>({});
  const [buyerName, setBuyerName] = useState(initialBuyer.name || user?.displayName || '');
  const [buyerEmail, setBuyerEmail] = useState(initialBuyer.email || user?.email || '');
  const [holders, setHolders] = useState<Record<string, HolderDraft>>({});
  const [promoCode, setPromoCode] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TicketOrder | null>(null);
  const [serverNow, setServerNow] = useState(() => new Date().toISOString());
  const [issuedTickets, setIssuedTickets] = useState<IssuedTicketView[]>([]);

  useEffect(() => {
    if (!user) return;
    if (!buyerName && user.displayName) setBuyerName(user.displayName);
    if (!buyerEmail && user.email) setBuyerEmail(user.email);
  }, [user, buyerName, buyerEmail]);

  const quantities = availableQuantities(chosenQuantities, ticketTypes);
  const selectedItems = ticketTypes
    .map((ticketType) => ({ ticketType, quantity: quantities[ticketType.id] || 0 }))
    .filter((entry) => entry.quantity > 0);
  const totalQuantity = selectedItems.reduce((sum, entry) => sum + entry.quantity, 0);
  const estimatedSubtotalMinor = selectedItems.reduce(
    (sum, entry) => sum + entry.ticketType.priceMinor * entry.quantity,
    0
  );
  const isAllFree = selectedItems.length > 0 && estimatedSubtotalMinor === 0;
  const effectiveMaxPerUser = Math.min(Math.max(maxTicketsPerUser || 5, 1), 100);

  const changeQuantity = (ticketType: PublicTicketTypeProjection, delta: number) =>
    setQuantities((prev) =>
      changedQuantities(
        availableQuantities(prev, ticketTypes),
        ticketType,
        delta,
        effectiveMaxPerUser
      )
    );

  const reserve = async () => {
    if (!user) {
      if (onRequireLogin) onRequireLogin();
      else setError(t('ticketCheckout.errors.loginRequired'));
      return;
    }
    if (!occurrenceId) return setError(t('ticketCheckout.errors.selectSession'));
    if (selectedItems.length === 0) return setError(t('ticketCheckout.errors.selectTicket'));
    if (!buyerName.trim() || !buyerEmail.trim()) {
      return setError(t('ticketCheckout.errors.buyerRequired'));
    }
    if (!termsAccepted) return setError(t('legal.accept.required'));
    // O servidor também recusa (AGENTS.md §7.10); aqui só evita a viagem e abre o aviso (D22).
    if (!user.emailVerified) {
      setError(t('ticketCheckout.errors.emailNotVerified'));
      openEmailVerificationPromptUseCase();
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const promoterLink = readPromoterLink();
      const result = await createTicketOrderUseCase({
        occurrenceId,
        items: selectedItems.map(({ ticketType, quantity }) => ({
          ticketTypeId: ticketType.id,
          quantity,
          holders: Array.from({ length: quantity }, (_, index) => {
            const custom = holders[`${ticketType.id}_${index}`];
            return {
              name: custom?.name?.trim() || buyerName.trim(),
              email: custom?.email?.trim() || buyerEmail.trim(),
            };
          }),
        })),
        buyer: { name: buyerName.trim(), email: buyerEmail.trim() },
        ...(promoCode.trim() ? { promoCode: promoCode.trim().toUpperCase() } : {}),
        ...(promoterLink ? { promoterCode: promoterLink } : {}),
        idempotencyKey: `ord_${occurrenceId}_${user.uid}_${crypto.randomUUID()}`,
        acceptedTermsVersion: BUYER_TERMS_VERSION,
      });
      setOrder(result.order);
      setServerNow(result.serverNow || new Date().toISOString());

      // Pago fica com `TicketPaymentOutcome`; aqui só os gratuitos saem prontos, com o QR.
      if (result.order.status === 'paid') {
        setIssuedTickets(await withQrCodes(result.issuedTickets));
        void reloadTicketTypes();
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'EMAIL_NOT_VERIFIED') {
        setError(t('ticketCheckout.errors.emailNotVerified'));
        openEmailVerificationPromptUseCase();
      } else if (err instanceof Error && isPromoError(err.message)) {
        setError(t(`ticketCheckout.errors.promo.${err.message}`));
      } else {
        setError(ticketErrorText(err, t('ticketCheckout.errors.createFailed'), i18n.language));
        // Estoque ou vendas mudaram durante a escolha: a lista mostra o que ainda há.
        if (STOCK_ERRORS.has(stableErrorCode(err))) void reloadTicketTypes();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setOrder(null);
    setIssuedTickets([]);
    setQuantities({});
    setError(null);
    void reloadTicketTypes();
  };

  return {
    quantities,
    selectedItems,
    totalQuantity,
    estimatedSubtotalMinor,
    isAllFree,
    effectiveMaxPerUser,
    changeQuantity,
    clearQuantities: () => setQuantities({}),
    buyer: { name: buyerName, email: buyerEmail, setName: setBuyerName, setEmail: setBuyerEmail },
    holders,
    setHolder: (key: string, holder: HolderDraft) =>
      setHolders((prev) => ({ ...prev, [key]: holder })),
    promoCode,
    setPromoCode,
    termsAccepted,
    setTermsAccepted,
    submitting,
    error,
    setError,
    order,
    serverNow,
    issuedTickets,
    reserve,
    reset,
  };
}

export type TicketCheckoutState = ReturnType<typeof useTicketCheckout>;
