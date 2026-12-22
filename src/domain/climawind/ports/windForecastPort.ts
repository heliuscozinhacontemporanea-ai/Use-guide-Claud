import type { ForecastDay } from '../types/windForecast';

/** Previsão de 10 dias de um lugar. */
export interface WindForecastPort {
  fetchForecast(lat: number, lon: number): Promise<ForecastDay[]>;
}
