import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BUYER_TERMS_VERSION } from '../../../shared/constants/legalTerms';
import { useBuyerPrice } from '../../../shared/hooks/useBuyerPrice';
import { usePromoCode } from '../../../shared/hooks/usePromoCode';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../shared/i18n/locale';
import { type LoginReason, useLoginToPay } from '../../../ui/hooks/useLoginToPay';
import { createPurchaseAttempt, releaseLeftBehind } from '../../../shared/utils/purchaseAttempt';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import { openEmailVerificationPromptUseCase, useAuthContext } from '../../auth';
import { createTicketOrderUseCase } from '../application/usecases/createTicketOrderUseCase';
import { expireTicketOrderUseCase } from '../application/usecases/expireTicketOrderUseCase';
import { quoteTicketOrderUseCase } from '../application/usecases/quoteTicketOrderUseCase';
import type { PublicTicketTypeProjection, TicketOrder } from '../types/ticketing';
import { type KeptTickets } from '../utils/keptTickets';
import { type IssuedTicketView, withQrCodes } from '../utils/issuedTicketQr';
import { readPromoterLink } from '../utils/promoterLinkStorage';
import { ticketErrorText } from '../utils/ticketErrorText';
import { useTicketSelection } from './useTicketSelection';

interface UseTicketCheckoutParams {
  occurrenceId: string;
  /** Início da data escolhida: longe demais, o Pix não vale (D57). */
  startsAt?: string;
  ticketTypes: PublicTicketTypeProjection[];
  maxTicketsPerUser: number;
  initialBuyerName?: string;
  reloadTicketTypes: () => Promise<void> | void;
  /** Onde a escolha fica guardada enquanto a pessoa entra: um por evento. */
  loginScope: string;
  /** Abre a folha de entrar, com "2 ingressos" à vista (D56). */
  onRequireLogin?: (countLabel: string) => void;
}

/** Escolher na página do evento, dizer quem vai e pagar; cada passo abre por cima do anterior. */
export type TicketCheckoutStep = 'choose' | 'details' | 'pay';

const STOCK_ERRORS = new Set([
  'LOT_SOLD_OUT',
  'LOT_NOT_ON_SALE',
  'LOT_NOT_FOUND',
  'NOT_ENOUGH_TICKETS',
]);
const PROMO_ERROR = /^PROMO_/;

/** Seleção, dados e reserva de ingressos de uma data. */
export function useTicketCheckout({
  occurrenceId,
  startsAt,
  ticketTypes,
  maxTicketsPerUser,
  initialBuyerName,
  reloadTicketTypes,
  loginScope,
  onRequireLogin,
}: UseTicketCheckoutParams) {
  const { t, i18n } = useTranslation();
  const { user } = useAuthContext();
  const login = useLoginToPay<KeptTickets>({
    scope: loginScope,
    isAuthenticated: Boolean(user),
    resume: (reason) => {
      if (reason === 'restore') setRestoring(true);
      else void (reason === 'promo' ? promo.apply() : reserve());
    },
  });
  const selection = useTicketSelection(
    ticketTypes,
    maxTicketsPerUser,
    login.kept?.occurrenceId === occurrenceId ? login.kept.quantities : undefined
  );
  const { selectedItems } = selection;
  const [step, setStep] = useState<TicketCheckoutStep>('choose');
  const [buyerName, setBuyerName] = useState(initialBuyerName || user?.displayName || '');
  const [holders, setHolders] = useState<Record<string, string>>({});
  const [restoring, setRestoring] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TicketOrder | null>(null);
  const [issuedTickets, setIssuedTickets] = useState<IssuedTicketView[]>([]);
  const [attempt] = useState(() => createPurchaseAttempt());

  useEffect(() => {
    if (!buyerName && user?.displayName) setBuyerName(user.displayName);
  }, [user, buyerName]);

  // Escolha que voltou (compra retomada ou app recarregado na entrada): com os lotes na tela, segue direto
  // para os dados. Se eles esgotaram, a pessoa escolhe outros aqui.
  useEffect(() => {
    if (!restoring || ticketTypes.length === 0) return;
    setRestoring(false);
    if (selection.totalQuantity > 0) setStep('details');
  }, [restoring, ticketTypes, selection.totalQuantity]);

  // O gratuito sai pronto na própria página: a compra termina quando a pessoa sai dela.
  const { finish } = login;
  const ready = order?.status === 'paid';
  useEffect(() => (ready ? finish : undefined), [ready, finish]);

  const items = selectedItems.map(({ ticketType, quantity }) => ({
    ticketTypeId: ticketType.id,
    quantity,
  }));
  const promo = usePromoCode({
    choice: JSON.stringify([occurrenceId, items]),
    quote: (promoCode) => quoteTicketOrderUseCase({ occurrenceId, items, promoCode }),
  });
  const price = useBuyerPrice({
    units: selection.units,
    // A escolha é por evento: todos os lotes dele têm o mesmo jeito de cobrar a taxa.
    sale: { family: 'tickets', mode: ticketTypes[0]?.serviceFeeMode ?? 'pass_to_buyer' },
    serviceStartsAt: startsAt,
    quote: promo.quote,
  });

  const requireLogin = (reason: LoginReason) => {
    const openLogin = onRequireLogin;
    if (!openLogin) return setError(t('ticketCheckout.errors.loginRequired'));
    login.ask(reason, { occurrenceId, quantities: selection.quantities }, () =>
      openLogin(t('checkout.units.ticket', { count: selection.totalQuantity }))
    );
  };

  const askToVerifyEmail = () => {
    setError(t('ticketCheckout.errors.emailNotVerified'));
    openEmailVerificationPromptUseCase();
  };

  const createOrder = async () => {
    const promoterLink = readPromoterLink();
    const choice = {
      occurrenceId,
      items: items.map((item) => ({
        ...item,
        holders: Array.from({ length: item.quantity }, (_, index) => ({
          name: holders[`${item.ticketTypeId}_${index}`]?.trim() || buyerName.trim(),
        })),
      })),
      buyer: { name: buyerName.trim() },
      ...(promo.text ? { promoCode: promo.text } : {}),
      ...(promoterLink ? { promoterCode: promoterLink } : {}),
      acceptedTermsVersion: BUYER_TERMS_VERSION,
    };
    const idempotencyKey = attempt.keyFor(choice);
    await releaseLeftBehind(attempt, idempotencyKey, expireTicketOrderUseCase);
    const locale = normalizeLocale(i18n.language) ?? DEFAULT_LOCALE;
    const result = await createTicketOrderUseCase({ ...choice, locale, idempotencyKey });
    attempt.opened(idempotencyKey, result.order.id);
    return result;
  };

  const reserve = async () => {
    if (!occurrenceId) return setError(t('ticketCheckout.errors.selectSession'));
    if (selectedItems.length === 0) return setError(t('ticketCheckout.errors.selectTicket'));
    if (!buyerName.trim()) return setError(t('ticketCheckout.errors.buyerRequired'));
    if (!termsAccepted) return setError(t('legal.accept.required'));
    if (!user) return requireLogin('pay');
    // O servidor também recusa (AGENTS.md §7.10); aqui só evita a viagem e abre o aviso (D22).
    if (!user.emailVerified) return askToVerifyEmail();

    setSubmitting(true);
    setError(null);
    try {
      if (!(await promo.settle())) return;
      const result = await createOrder();
      setOrder(result.order);
      if (result.order.status !== 'paid') {
        setStep('pay');
        return;
      }
      // Só o gratuito sai pronto, com o QR; o pago segue na página "Pagar".
      setIssuedTickets(await withQrCodes(result.issuedTickets));
      setStep('choose');
      void reloadTicketTypes();
    } catch (err) {
      const code = stableErrorCode(err);
      if (code === 'EMAIL_NOT_VERIFIED') askToVerifyEmail();
      else if (PROMO_ERROR.test(code)) promo.refuse(code);
      else {
        setError(ticketErrorText(err, t('ticketCheckout.errors.createFailed'), i18n.language));
        // Estoque ou vendas mudaram durante a escolha: a lista mostra o que ainda há.
        if (STOCK_ERRORS.has(code)) void reloadTicketTypes();
      }
    } finally {
      setSubmitting(false);
    }
  };

  /** O tempo de pagar acabou: volta aos dados com a mesma escolha, para guardar os ingressos de novo (D56). */
  const chooseAgain = () => {
    attempt.renew();
    setOrder(null);
    setStep('details');
    setError(null);
    void reloadTicketTypes();
  };

  const reset = () => {
    login.finish();
    attempt.renew();
    setStep('choose');
    setOrder(null);
    setIssuedTickets([]);
    selection.clear();
    setHolders({});
    promo.remove();
    setTermsAccepted(false);
    setError(null);
    void reloadTicketTypes();
  };

  return {
    ...selection,
    step,
    goTo: (next: TicketCheckoutStep) => {
      setError(null);
      setStep(next);
    },
    /** Preço completo da escolha, com o cupom, em cada forma de pagar. */
    price,
    promo: user
      ? promo
      : {
          ...promo,
          apply: async () => {
            requireLogin('promo');
            return false;
          },
        },
    buyer: { name: buyerName, setName: setBuyerName },
    holders,
    setHolder: (key: string, name: string) => setHolders((prev) => ({ ...prev, [key]: name })),
    termsAccepted,
    setTermsAccepted,
    submitting,
    error,
    order,
    issuedTickets,
    reserve,
    chooseAgain,
    reset,
  };
}

export type TicketCheckoutState = ReturnType<typeof useTicketCheckout>;
