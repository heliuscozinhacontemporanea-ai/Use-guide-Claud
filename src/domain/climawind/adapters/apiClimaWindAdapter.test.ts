import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClimaWindAdapter, WeatherUnavailableError } from './apiClimaWindAdapter';

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock('../../../shared/infrastructure/firebase/firebaseApiFetch', () => ({
  firebaseApiFetch: fetchMock,
}));

const reply = (status: number, body: unknown) =>
  ({ ok: status < 400, status, json: async () => body }) as Response;

describe('ApiClimaWindAdapter (Agora em, D37)', () => {
  beforeEach(() => fetchMock.mockReset());

  it('devolve só o agora, arredondado, sem maré nem condição em texto', async () => {
    fetchMock.mockResolvedValue(
      reply(200, {
        current: { temperature_2m: 27.6, wind_speed_10m: 17.5, wind_direction_10m: 92 },
        hourly: { time: ['2026-11-29T12:00'], wind_speed_10m: [18] },
      })
    );
    const data = await new ApiClimaWindAdapter().fetchWindData(-2.805, -40.44);
    expect(data).toEqual({ temp: 28, windSpeed: 18, windDir: 92 });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('latitude=-2.805&longitude=-40.44');
  });

  it('erro do servidor ou resposta sem "current" vira o código WEATHER_UNAVAILABLE', async () => {
    fetchMock.mockResolvedValueOnce(reply(503, { error: { message: 'detalhe interno' } }));
    await expect(new ApiClimaWindAdapter().fetchWindData(0, 0)).rejects.toBeInstanceOf(
      WeatherUnavailableError
    );
    fetchMock.mockResolvedValueOnce(reply(200, {}));
    await expect(new ApiClimaWindAdapter().fetchWindData(0, 0)).rejects.toMatchObject({
      code: 'WEATHER_UNAVAILABLE',
    });
  });
});
