import { firebaseApiFetch } from '../../../shared/infrastructure/firebase/firebaseApiFetch';
import type { ClimaWindPort } from '../ports/climaWindPort';
import type { ApiWeatherResponse, ClimaWindData } from '../types/climaWind';

/** Falha estável: a tela não mostra a mensagem do servidor nem do fornecedor (AGENTS.md §10.2). */
export class WeatherUnavailableError extends Error {
  readonly code = 'WEATHER_UNAVAILABLE';
  constructor() {
    super('WEATHER_UNAVAILABLE');
  }
}

/**
 * Condições de agora pelo proxy /api/weather do backend, que escolhe o fornecedor (MET Norway ou
 * Open-Meteo). Os parâmetros além da coordenada só formam a chave do cache do servidor.
 */
export class ApiClimaWindAdapter implements ClimaWindPort {
  async fetchWindData(lat: number, lon: number): Promise<ClimaWindData> {
    const res = await firebaseApiFetch(
      `/api/weather?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,uv_index&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=kn&timezone=auto&forecast_days=2&past_days=1`,
      // Os fornecedores têm fallback no servidor; 10 s cobre a troca entre eles.
      { signal: AbortSignal.timeout(10_000) }
    );
    if (!res.ok) throw new WeatherUnavailableError();

    const json = (await res.json()) as ApiWeatherResponse;
    const current = json?.current;
    if (!current) throw new WeatherUnavailableError();

    return {
      temp: Math.round(current.temperature_2m ?? 0),
      windSpeed: Math.round(current.wind_speed_10m ?? 0),
      windDir: current.wind_direction_10m ?? 0,
    };
  }
}
