import { Suspense } from 'react';
import { UserRole, useAuthContext } from '../../domain/auth';
import type { GuideItem } from '../../domain/guide';
import { trackInteractionUseCase } from '../../domain/insights';
import { ListingClaimRow } from '../../domain/partners';
import { useUI } from '../../shared/stores/useUIStore';
import { DelayedFallback } from '../../ui/lazy/DelayedFallback';
import { claimTargetOf } from '../claim/claimTarget';
import { useClaimListing } from '../claim/useClaimListing';
import {
  EventTicketingPurchasePanel,
  FavoriteButton,
  ItemBookingComposition,
  ListingDetail,
  ReviewSection,
} from '../lazy/screens';
import { useSideMenu } from '../menu/useSideMenu';
import { renderPurchasePayment } from './renderPurchasePayment';

// Categorias com reserva pelo app (passeio, translado, aluguel e entrada de atração).
const BOOKABLE_CATEGORIES = ['tour', 'transfer', 'rental', 'sight'];

// Pergunta da avaliação conforme o tipo de experiência (veja `ReviewSection`).
const REVIEW_PROMPT: Record<string, 'tour' | 'rental' | 'transfer' | 'stay' | 'restaurant'> = {
  tour: 'tour',
  transfer: 'transfer',
  rental: 'rental',
  hotel: 'stay',
  restaurant: 'restaurant',
};

/** Espaço do bloco de compra enquanto o código dele chega (DESIGN.md P15). */
function BlockFallback() {
  return (
    <DelayedFallback>
      <div className="h-24 rounded-card bg-surface border border-line animate-pulse-slow" />
    </DelayedFallback>
  );
}

/**
 * Anúncio aberto (guide) com a reserva (bookings) ou a compra de ingressos (ticketing), o favoritar
 * (favorites) e as avaliações (reviews) montados dentro.
 * `coversTabBar`: aberto por cima da busca; senão é página da aba, abaixo da barra de abas.
 */
export function ListingDetailComposition({
  item,
  coversTabBar,
  growsFromCard,
  onClose,
}: {
  item: GuideItem;
  coversTabBar: boolean;
  growsFromCard: boolean;
  onClose: () => void;
}) {
  const { user } = useAuthContext();
  const { openLoginForChoice } = useUI();
  const { openMenu } = useSideMenu();
  const event = item.category === 'event';
  const startClaim = useClaimListing();
  // O admin cuida do anúncio do Use Guide pelo painel; o convite é para o dono do lugar.
  const claimTarget = user?.role === UserRole.ADMIN ? null : claimTargetOf(item);

  return (
    <Suspense fallback={null}>
      <ListingDetail
        item={item}
        coversTabBar={coversTabBar}
        growsFromCard={growsFromCard}
        onClose={onClose}
        favorite={(scrollY) => (
          <Suspense fallback={null}>
            <FavoriteButton
              itemId={item.id}
              collectionName={event ? 'events' : 'items'}
              partnerId={item.partnerId}
              scrollY={scrollY}
              itemDetails={{
                name: item.name,
                image: item.image,
                category: item.category,
                location: item.location,
                rating: item.rating,
                description: item.description,
              }}
            />
          </Suspense>
        )}
        reviews={
          event ? undefined : (
            <Suspense fallback={<BlockFallback />}>
              <ReviewSection
                itemId={item.id}
                partnerId={item.partnerId}
                ownerId={item.ownerId}
                prompt={REVIEW_PROMPT[item.category] ?? 'default'}
              />
              {/* Fim do anúncio do Use Guide: o dono assume o lugar (D35, 3b). */}
              {claimTarget ? (
                <div className="mt-4">
                  <ListingClaimRow onClaim={() => startClaim(claimTarget)} />
                </div>
              ) : null}
            </Suspense>
          )
        }
        renderBooking={
          BOOKABLE_CATEGORIES.includes(item.category)
            ? (included) => (
                <Suspense fallback={<BlockFallback />}>
                  <ItemBookingComposition guideItemId={item.id} between={included} />
                </Suspense>
              )
            : undefined
        }
        ticketPanel={
          event ? (
            <Suspense fallback={<BlockFallback />}>
              <EventTicketingPurchasePanel
                eventId={item.id}
                eventTitle={item.name}
                place={{ timeZone: item.timeZone, city: item.city }}
                userName={user?.displayName || undefined}
                onRequireLogin={openLoginForChoice}
                onViewTickets={() => openMenu('tickets', { closeItem: true })}
                onViewPurchases={() => openMenu('purchases', { closeItem: true })}
                onChosen={() => void trackInteractionUseCase(item.id, 'purchase_chosen', 'events')}
                renderPayment={renderPurchasePayment}
              />
            </Suspense>
          ) : undefined
        }
      />
    </Suspense>
  );
}
