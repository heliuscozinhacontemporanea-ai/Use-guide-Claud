import { useState, useEffect, useCallback } from 'react';
import { ClimaWindData } from '../types/climaWind';
import { climaWindAdapter } from '../factory';
import { REGIONAL_LOCATION } from '../utils/regionalLocation';

export function useClimaWind(
  lat: number = REGIONAL_LOCATION.lat,
  lon: number = REGIONAL_LOCATION.lon,
  pollingIntervalMs: number = 1000 * 60 * 30
) {
  const [data, setData] = useState<ClimaWindData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadClimaWind = useCallback(
    async (retries = 3) => {
      try {
        setError(null);
        const result = await climaWindAdapter.fetchWindData(lat, lon);
        setData(result);
        setLoading(false);
      } catch (err: unknown) {
        if (retries > 0) {
          console.warn(`Consulta falhou. Retentando em 2 segundos... (${retries} restantes)`);
          setTimeout(() => loadClimaWind(retries - 1), 2000);
        } else {
          // Código estável: a tela não mostra mensagem do servidor (AGENTS.md §10.2).
          setError('WEATHER_UNAVAILABLE');
          setLoading(false);
          console.error('[useClimaWind] condições de vento indisponíveis:', err);
        }
      }
    },
    [lat, lon]
  );

  useEffect(() => {
    setLoading(true);
    loadClimaWind();

    // Polling a cada 30 minutos — respeita limites de quota das APIs meteorológicas
    const intervalId = setInterval(() => loadClimaWind(), pollingIntervalMs);
    return () => clearInterval(intervalId);
  }, [loadClimaWind, pollingIntervalMs]);

  const refresh = () => {
    setLoading(true);
    return loadClimaWind();
  };

  return { data, loading, error, refresh };
}
