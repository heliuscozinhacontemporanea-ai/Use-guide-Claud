import { Compass, Heart, Star, Ticket } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { useMyBookings } from '../../domain/bookings';
import { useFavorites } from '../../domain/favorites';
import { useMyReviews } from '../../domain/reviews';
import { useUserTicketsAndOrders } from '../../domain/ticketing';
import { ShortcutTile } from '../../ui/components/ShortcutTile';
import { isTodayAtPlace, splitToday } from './profileHighlights';
import { type NextUp, ProfileNextUpCard } from './ProfileNextUpCard';

interface ProfileHighlightsProps {
  onOpenTickets: () => void;
  onOpenBookings: () => void;
  onOpenFavorites: () => void;
  onOpenReviews: () => void;
}

const NUMBER = <b className="font-semibold text-ink tabular-nums" />;
const TODAY_NUMBER = <b className="font-semibold tabular-nums" />;

type NextUpDate = Pick<NextUp, 'startsAt' | 'timeZone'>;

/** "1 hoje" e "1 hoje · mais 2" em verde; sem nada no dia, "2 próximas" (D37). */
function UpcomingSummary({
  entries,
  pluralKey,
  now,
}: {
  entries: readonly NextUpDate[];
  pluralKey: 'profile.summary.tickets' | 'profile.summary.bookings';
  now: Date;
}) {
  const { today, later } = splitToday(entries, now);
  if (today === 0) {
    return <Trans i18nKey={pluralKey} count={later} components={{ b: NUMBER }} />;
  }
  return (
    <span className="text-accent">
      <Trans
        i18nKey={later ? 'profile.summary.todayAndLater' : 'profile.summary.today'}
        values={{ today, later }}
        components={{ b: TODAY_NUMBER }}
      />
    </span>
  );
}

/**
 * Perfil (D19): o próximo evento ou serviço e os atalhos com números. Junta ingressos, reservas,
 * favoritos e avaliações, cada um pelo próprio domínio.
 */
export function ProfileHighlightsComposition({
  onOpenTickets,
  onOpenBookings,
  onOpenFavorites,
  onOpenReviews,
}: ProfileHighlightsProps) {
  const { t } = useTranslation();
  const wallet = useUserTicketsAndOrders(true);
  const bookings = useMyBookings();
  const { favorites, loading: favoritesLoading } = useFavorites();
  const reviews = useMyReviews();
  const now = new Date();

  const ticketEntries: NextUp[] = [];
  const byOrder = new Map<string, NextUp>();
  for (const ticket of wallet.tickets) {
    const event = ticket.eventSnapshot;
    if (ticket.status !== 'issued' || !event) continue;
    if (new Date(event.startsAt).getTime() <= now.getTime()) continue;
    const entry: NextUp = {
      kind: 'ticket',
      title: event.title,
      startsAt: event.startsAt,
      place: event.locationName ?? null,
      timeZone: event.timeZone,
      city: event.city,
      count: 1,
    };
    ticketEntries.push(entry);
    // O "Próximo" é por pedido: dois ingressos do mesmo pedido viram "2 ingressos".
    const current = byOrder.get(ticket.orderId);
    if (current) current.count += 1;
    else byOrder.set(ticket.orderId, { ...entry });
  }
  const bookingEntries: NextUp[] = bookings.data
    .filter(
      (booking) =>
        booking.status === 'confirmed' && new Date(booking.offer.startsAt).getTime() > now.getTime()
    )
    .map((booking) => ({
      kind: 'booking',
      title: booking.offer.title,
      startsAt: booking.offer.startsAt,
      place: booking.offer.meetingPoint,
      timeZone: booking.offer.timeZone ?? undefined,
      city: booking.offer.city ?? undefined,
      count: booking.participantsCount,
    }));
  const next = [...byOrder.values(), ...bookingEntries].sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt)
  )[0];

  const ticketsLoading = wallet.loading && wallet.tickets.length === 0;
  const bookingsLoading = bookings.loading && bookings.data.length === 0;
  const reviewsLoading = reviews.loading && reviews.data.length === 0;

  return (
    <div className="space-y-4">
      {next && (
        <ProfileNextUpCard
          next={next}
          isToday={isTodayAtPlace(next, now)}
          onOpen={next.kind === 'ticket' ? onOpenTickets : onOpenBookings}
        />
      )}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(max(8rem,calc(50%-0.75rem)),100%),1fr))] gap-3">
        <ShortcutTile
          icon={<Ticket size={20} aria-hidden="true" />}
          label={t('profile.tiles.tickets')}
          summary={
            ticketsLoading ? null : (
              <UpcomingSummary
                entries={ticketEntries}
                pluralKey="profile.summary.tickets"
                now={now}
              />
            )
          }
          onClick={onOpenTickets}
        />
        <ShortcutTile
          icon={<Compass size={20} aria-hidden="true" />}
          label={t('profile.tiles.bookings')}
          summary={
            bookingsLoading ? null : (
              <UpcomingSummary
                entries={bookingEntries}
                pluralKey="profile.summary.bookings"
                now={now}
              />
            )
          }
          onClick={onOpenBookings}
        />
        <ShortcutTile
          icon={<Heart size={20} aria-hidden="true" />}
          label={t('profile.tiles.favorites')}
          summary={
            favoritesLoading && favorites.length === 0 ? null : (
              <Trans
                i18nKey="profile.summary.favorites"
                count={favorites.length}
                components={{ b: NUMBER }}
              />
            )
          }
          onClick={onOpenFavorites}
        />
        <ShortcutTile
          icon={<Star size={20} aria-hidden="true" />}
          label={t('profile.tiles.reviews')}
          summary={
            reviewsLoading ? null : reviews.hasMore ? (
              <Trans
                i18nKey="profile.summary.reviewsMore"
                values={{ value: reviews.data.length }}
                components={{ b: NUMBER }}
              />
            ) : (
              <Trans
                i18nKey="profile.summary.reviews"
                count={reviews.data.length}
                components={{ b: NUMBER }}
              />
            )
          }
          onClick={onOpenReviews}
        />
      </div>
    </div>
  );
}
