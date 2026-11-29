export interface WindPoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  speed?: number;
  dir?: number;
}

/** Condições de agora na região ("Agora em", D37). */
export interface ClimaWindData {
  temp: number;
  windSpeed: number;
  windDir: number;
}

export interface ApiWeatherResponse {
  current?: {
    temperature_2m?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
  };
}
