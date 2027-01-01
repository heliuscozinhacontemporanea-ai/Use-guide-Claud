import type { ReactNode } from 'react';
import { useAuthContext } from '../../domain/auth';
import { BookingOfferPanel } from '../../domain/bookings';
import { trackInteractionUseCase } from '../../domain/insights';
import { useUI } from '../../shared/stores/useUIStore';
import { useSideMenu } from '../menu/useSideMenu';
import { renderBookingPayment } from './renderBookingPayment';

/** Liga o painel de reserva (bookings) ao login (auth), ao menu e ao pagamento (payment). */
export function ItemBookingComposition({
  guideItemId,
  between,
}: {
  guideItemId: string;
  /** Seções do anúncio entre a oferta e a política ("O que está incluído"). */
  between?: ReactNode;
}) {
  const { user } = useAuthContext();
  const { openLoginForChoice } = useUI();
  const { openMenu } = useSideMenu();

  return (
    <BookingOfferPanel
      guideItemId={guideItemId}
      between={between}
      isAuthenticated={Boolean(user)}
      onRequireLogin={openLoginForChoice}
      onViewMyBookings={() => openMenu('bookings', { closeItem: true })}
      onViewPurchases={() => openMenu('purchases', { closeItem: true })}
      onChosen={() => void trackInteractionUseCase(guideItemId, 'purchase_chosen', 'items')}
      renderPaymentElement={renderBookingPayment}
    />
  );
}
