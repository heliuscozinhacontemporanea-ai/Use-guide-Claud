const RAD = Math.PI / 180;
// Zênite oficial do pôr do sol: o centro do Sol 50′ abaixo do horizonte (refração + raio do disco).
const SUNSET_ZENITH = 90.833;

const wrap = (value: number, range: number) => ((value % range) + range) % range;

/**
 * Hora do pôr do sol (UTC) no dia `day` (AAAA-MM-DD, calendário do lugar), pelo algoritmo do
 * "Almanac for Computers" (U.S. Naval Observatory), com erro de cerca de 1 minuto nos trópicos.
 * O MET Norway, fornecedor principal do vento, não manda o horário do sol; a conta é local e não
 * depende de rede. `null` quando o Sol não se põe nesse dia (regiões polares).
 * Referência: https://edwilliams.org/sunrise_sunset_algorithm.htm
 */
export function sunsetAt(day: string, lat: number, lon: number): Date | null {
  const [year, month, date] = day.split('-').map(Number);
  if (!year || !month || !date) return null;
  const midnightUtc = Date.UTC(year, month - 1, date);
  const dayOfYear = Math.round((midnightUtc - Date.UTC(year, 0, 0)) / 86_400_000);

  const lonHour = lon / 15;
  const t = dayOfYear + (18 - lonHour) / 24;
  const meanAnomaly = 0.9856 * t - 3.289;
  const trueLon = wrap(
    meanAnomaly +
      1.916 * Math.sin(meanAnomaly * RAD) +
      0.02 * Math.sin(2 * meanAnomaly * RAD) +
      282.634,
    360
  );
  let rightAscension = wrap(Math.atan(0.91764 * Math.tan(trueLon * RAD)) / RAD, 360);
  rightAscension += Math.floor(trueLon / 90) * 90 - Math.floor(rightAscension / 90) * 90;
  rightAscension /= 15;

  const sinDec = 0.39782 * Math.sin(trueLon * RAD);
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosHour =
    (Math.cos(SUNSET_ZENITH * RAD) - sinDec * Math.sin(lat * RAD)) / (cosDec * Math.cos(lat * RAD));
  if (cosHour < -1 || cosHour > 1) return null;

  const hourAngle = Math.acos(cosHour) / RAD / 15;
  const localMeanTime = hourAngle + rightAscension - 0.06571 * t - 6.622;
  const utcHours = wrap(localMeanTime - lonHour, 24);
  return new Date(midnightUtc + utcHours * 3_600_000);
}
