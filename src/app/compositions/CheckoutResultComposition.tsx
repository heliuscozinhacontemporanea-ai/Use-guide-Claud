import { Clock, LogIn, SearchX } from 'lucide-react';
import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useAuthContext } from '../../domain/auth';
import { BookingPaymentOutcome } from '../../domain/bookings';
import { TicketPaymentOutcome } from '../../domain/ticketing';
import { BOTTOM_NAV_CLEARANCE } from '../../shared/constants/bottomNav';
import { useLocalizedRouting } from '../../shared/hooks/useLocalizedRouting';
import { useUI, useUIStore } from '../../shared/stores/useUIStore';
import { MessagePage } from '../../ui/components/MessagePage';
import {
  type PurchaseOutcomeActions,
  PurchaseOutcomeCard,
} from '../../ui/components/purchases/PurchaseOutcomeCard';
import { finishPurchase } from '../../ui/hooks/useLoginToPay';
import { type MenuView, menuParamFor } from '../menu/menuViews';
import { renderPurchasePayment } from './renderPurchasePayment';

/** Retorno do Stripe (`return_url`) quando o método de pagamento exige redirecionamento. */
export function CheckoutResultComposition() {
  const { t } = useTranslation();
  const { goTo } = useLocalizedRouting();
  const [searchParams] = useSearchParams();
  const kind = searchParams.get('kind');
  const orderId = searchParams.get('orderId');
  const bookingId = searchParams.get('bookingId');
  const paymentIntentId = searchParams.get('payment_intent') ?? undefined;

  if (kind === 'debt') {
    // A dívida é quitada só pelo webhook (AGENTS.md §8.4); aqui apenas orientamos o parceiro.
    return (
      <MessagePage
        icon={Clock}
        title={t('pages.debtPaymentTitle')}
        description={t('pages.debtPaymentDescription')}
        actionLabel={t('pages.openPartnerArea')}
        onAction={() => goTo('explore', '?partner=1')}
      />
    );
  }

  if (kind === 'plan') {
    // Plano é confirmado só pelo webhook (AGENTS.md §8.4); aqui apenas orientamos o parceiro.
    return (
      <MessagePage
        icon={Clock}
        title={t('pages.planPaymentTitle')}
        description={t('pages.planPaymentDescription')}
        actionLabel={t('pages.openPartnerArea')}
        onAction={() => goTo('explore', '?partner=1')}
      />
    );
  }

  const openMenu = (view: MenuView, replace = false) =>
    goTo('explore', `?menu=${menuParamFor(view)}`, { replace });
  const openItem = (itemId: string, type: 'event' | 'item') =>
    goTo(
      type === 'event' ? 'events' : 'explore',
      `?item=${encodeURIComponent(itemId)}&type=${type}`
    );
  const actionsFor = (type: 'event' | 'item'): PurchaseOutcomeActions => ({
    viewPurchase: () => openMenu(type === 'event' ? 'tickets' : 'bookings'),
    viewPurchases: (options) => openMenu('purchases', options?.leaving),
    openListing: (itemId) => openItem(itemId, type),
    chooseAgain: (itemId) => openItem(itemId, type),
    secondary: { label: t('pages.backHome'), onAction: () => goTo('explore') },
  });

  if (bookingId) {
    return (
      <SignedInResult copy="booking" actions={actionsFor('item')}>
        <BookingPaymentOutcome
          key={bookingId}
          bookingId={bookingId}
          heading="h1"
          actions={actionsFor('item')}
          renderPayment={renderPurchasePayment}
        />
      </SignedInResult>
    );
  }

  if (!orderId) {
    return (
      <MessagePage
        icon={SearchX}
        title={t('pages.notFoundTitle')}
        description={t('pages.checkoutResultMissing')}
        actionLabel={t('pages.backHome')}
        onAction={() => goTo('explore')}
      />
    );
  }

  return (
    <SignedInResult copy="tickets" actions={actionsFor('event')}>
      <TicketPaymentOutcome
        key={orderId}
        orderId={orderId}
        returnedPaymentIntentId={paymentIntentId}
        heading="h1"
        actions={actionsFor('event')}
        renderPayment={renderPurchasePayment}
      />
    </SignedInResult>
  );
}

/** A página abre do zero ao voltar do banco: a consulta espera o login do aparelho ser lido. */
function SignedInResult({
  copy,
  actions,
  children,
}: {
  copy: 'tickets' | 'booking';
  actions: PurchaseOutcomeActions;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { user, loading } = useAuthContext();
  const { openLoginModal } = useUI();

  // O banco recarrega o app: o @ continua esperando até a pessoa sair do resultado (D57).
  useEffect(() => {
    useUIStore.getState().setUsernameWaits(true);
    return finishPurchase;
  }, []);

  if (!loading && !user) {
    return (
      <MessagePage
        icon={LogIn}
        title={t('purchaseOutcome.signIn.title')}
        description={t('purchaseOutcome.signIn.text')}
        actionLabel={t('pages.signIn')}
        onAction={openLoginModal}
        secondary={actions.secondary}
      />
    );
  }

  return (
    // A barra de abas fica por cima desta página: o botão de pagar segue o conteúdo, sem fixar no pé.
    <div
      className="px-4 pt-16 max-w-lg mx-auto [--bar-position:relative]"
      style={{ paddingBottom: BOTTOM_NAV_CLEARANCE }}
    >
      {user ? (
        children
      ) : (
        <PurchaseOutcomeCard
          step="confirming"
          copy={copy}
          status={null}
          actions={actions}
          heading="h1"
          onReload={() => undefined}
          onRetryPayment={() => undefined}
        />
      )}
    </div>
  );
}
