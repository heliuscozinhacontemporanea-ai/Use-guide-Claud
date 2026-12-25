import { ChevronRight, Compass, MapPin, Ticket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDate } from '../../shared/utils/businessDateTime';
import { placeTimeSuffix } from '../../shared/utils/placeTime';

export interface NextUp {
  kind: 'ticket' | 'booking';
  title: string;
  startsAt: string;
  place: string | null;
  timeZone?: string;
  city?: string;
  count: number;
}

const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
const DAY_AND_TIME: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  ...TIME,
};

/** "Próximo" do Perfil (D19): no mesmo dia, o selo Hoje e só a hora do lugar (D37). */
export function ProfileNextUpCard({
  next,
  isToday,
  onOpen,
}: {
  next: NextUp;
  isToday: boolean;
  onOpen: () => void;
}) {
  const { t, i18n } = useTranslation();
  const when = formatBusinessDate(
    next.startsAt,
    i18n.language,
    isToday ? TIME : DAY_AND_TIME,
    next.timeZone
  );
  return (
    <section>
      <h3 className="text-meta font-semibold text-ink-muted px-1 mb-2">{t('profile.next')}</h3>
      <button
        type="button"
        onClick={onOpen}
        className="press w-full p-4 rounded-card bg-surface border border-line flex flex-wrap gap-3 text-left focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        <span className="mt-px shrink-0 text-accent">
          {next.kind === 'ticket' ? (
            <Ticket size={20} aria-hidden="true" />
          ) : (
            <Compass size={20} aria-hidden="true" />
          )}
        </span>
        <span className="flex-1 min-w-[min(8rem,100%)]">
          <span className="block text-body font-semibold text-ink break-words">{next.title}</span>
          <span className="block text-meta text-ink-muted tabular-nums">
            {isToday && (
              <span className="inline-flex items-center h-5 px-2 mr-1.5 rounded-full bg-accent-soft text-caption font-semibold text-accent">
                {t('profile.today')}
              </span>
            )}
            {when}
            {placeTimeSuffix(t, next, next.startsAt)} ·{' '}
            {t(next.kind === 'ticket' ? 'profile.nextTickets' : 'profile.nextParticipants', {
              count: next.count,
            })}
          </span>
          {next.place && (
            <span className="mt-1 flex items-center gap-1.5 text-meta text-ink-muted min-w-0">
              <MapPin size={16} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{next.place}</span>
            </span>
          )}
        </span>
        <ChevronRight
          size={20}
          className="text-ink-subtle mt-1 ml-auto shrink-0"
          aria-hidden="true"
        />
      </button>
    </section>
  );
}
