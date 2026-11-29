import { ChevronRight, Sunset, Thermometer, Wind } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { placeTimeSuffix } from '../../../shared/utils/placeTime';
import { zonedDayKey } from '../../../shared/utils/timeZones';
import { useClimaWind } from '../hooks/useClimaWind';
import { REGIONAL_LOCATION } from '../utils/regionalLocation';
import { sunsetAt } from '../utils/sunset';
import { ConditionsDetailModal } from './ConditionsDetailModal';

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'] as const;

/** Rosa dos ventos em 8 pontos; a sigla segue o português, como no restante do vento do app. */
function cardinalOf(degrees: number): string {
  return CARDINALS[Math.round((((degrees % 360) + 360) % 360) / 45) % 8] ?? 'N';
}

/** O próximo pôr do sol no lugar: o de hoje ou, se já passou, o de amanhã. */
function nextSunset(now: Date): Date | null {
  const { lat, lon, timeZone } = REGIONAL_LOCATION;
  const today = sunsetAt(zonedDayKey(now.toISOString(), timeZone), lat, lon);
  if (!today || today.getTime() > now.getTime()) return today;
  const tomorrow = new Date(now.getTime() + 86_400_000);
  return sunsetAt(zonedDayKey(tomorrow.toISOString(), timeZone), lat, lon);
}

/**
 * "Agora em {destino}" (página do destino, D37): vento, temperatura e o próximo pôr do sol da região;
 * o toque abre a previsão completa. Os três destinos ficam na mesma área da previsão regional.
 */
export function NowConditionsCard({
  placeName,
  placeKey,
}: {
  placeName: string;
  /** Escolhe a preposição do lugar ("Agora no Preá"); sem ela, "Agora em". */
  placeKey?: string;
}) {
  const { t, i18n } = useTranslation();
  const { data, loading } = useClimaWind(REGIONAL_LOCATION.lat, REGIONAL_LOCATION.lon);
  const [open, setOpen] = useState(false);
  if (loading || !data) return null;
  const number = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 });
  const sunset = nextSunset(new Date());
  const place = { timeZone: REGIONAL_LOCATION.timeZone };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="press mx-4 w-[calc(100%-2rem)] min-h-16 px-4 py-3 rounded-card bg-surface border border-line flex items-center gap-3 text-left focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        <span className="flex-1 min-w-0">
          <span className="block text-caption text-ink-muted">
            {t('wind.now.title', { name: placeName, context: placeKey })} ·{' '}
            <span className="text-success">
              <span
                aria-hidden="true"
                className="inline-block size-1.5 rounded-full bg-success mr-1 align-middle"
              />
              {t('wind.now.live')}
            </span>
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-control text-ink tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Wind size={16} className="text-ink-muted" aria-hidden="true" />
              {t('wind.now.wind', {
                speed: number.format(data.windSpeed),
                direction: cardinalOf(data.windDir),
              })}
            </span>
            <span className="inline-flex items-center gap-1">
              <Thermometer size={16} className="text-ink-muted" aria-hidden="true" />
              {t('wind.now.temperature', { value: number.format(data.temp) })}
            </span>
            {sunset && (
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Sunset size={16} className="text-ink-muted" aria-hidden="true" />
                <span className="sr-only">{t('wind.now.sunset')}</span>
                {new Intl.DateTimeFormat(i18n.language, {
                  timeZone: place.timeZone,
                  hour: '2-digit',
                  minute: '2-digit',
                }).format(sunset)}
                {placeTimeSuffix(t, place, sunset.toISOString())}
              </span>
            )}
          </span>
        </span>
        <ChevronRight size={20} className="text-ink-subtle shrink-0" aria-hidden="true" />
      </button>
      <ConditionsDetailModal
        isOpen={open}
        onClose={() => setOpen(false)}
        location={REGIONAL_LOCATION}
      />
    </>
  );
}
