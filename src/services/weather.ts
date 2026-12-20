import { addDays, ymd } from '../utils/date';

// Weather comes from Open-Meteo (free, no API key). Values are stored in metric and
// converted only for display. Nothing here produces health or risk judgements.

export interface DayForecast {
  date: string; // YYYY-MM-DD
  code: number; // WMO weather code
  maxC: number;
  minC: number;
  precipMm: number;
  snowCm: number;
  windKmh: number;
}

export interface Forecast {
  source: 'live' | 'demo';
  fetchedAt: string;
  current: { tempC: number; code: number; windKmh: number };
  daily: DayForecast[];
}

const CODES: [number[], string][] = [
  [[0], 'Clear'], [[1], 'Mostly clear'], [[2], 'Partly cloudy'], [[3], 'Overcast'],
  [[45, 48], 'Fog'], [[51, 53, 55, 56, 57], 'Drizzle'], [[61, 63, 65], 'Rain'], [[66, 67], 'Freezing rain'],
  [[71, 73], 'Snow'], [[75], 'Heavy snow'], [[77], 'Snow grains'], [[80, 81, 82], 'Rain showers'],
  [[85, 86], 'Snow showers'], [[95, 96, 99], 'Thunderstorm'],
];

export const describe = (code: number) => CODES.find(([c]) => c.includes(code))?.[1] ?? 'Unknown';
export const isSnowy = (code: number) => [71, 73, 75, 77, 85, 86].includes(code);
export const isIcy = (code: number) => [56, 57, 66, 67].includes(code);

/** Plain, factual travel notes about the forecast. Logistics only, never health advice. */
export function travelNote(d: DayForecast): string | null {
  if (d.snowCm >= 5 || d.code === 75) return 'Significant snowfall forecast: a good day to have a backup ride confirmed.';
  if (isIcy(d.code)) return 'Freezing rain forecast: roads and walkways may be icy.';
  if (d.snowCm > 0 || isSnowy(d.code)) return 'Some snow forecast: allow extra travel time.';
  if (d.windKmh >= 40) return 'Strong winds forecast.';
  if (d.minC <= -18) return 'Very cold temperatures forecast: plan for warm-up time for the car.';
  return null;
}

export const temp = (c: number, unit: 'F' | 'C') => `${Math.round(unit === 'F' ? c * 9 / 5 + 32 : c)}°`;
export const wind = (kmh: number, unit: 'F' | 'C') => (unit === 'F' ? `${Math.round(kmh / 1.609)} mph` : `${Math.round(kmh)} km/h`);
export const snow = (cm: number, unit: 'F' | 'C') => (unit === 'F' ? `${(cm / 2.54).toFixed(1)} in` : `${cm.toFixed(1)} cm`);

/**
 * When the data was produced, from the response itself. An offline copy from the service worker
 * then shows its real age instead of "just now".
 */
export function observedAt(localTime: unknown, offsetSec: unknown): string | null {
  if (typeof localTime !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(localTime) || typeof offsetSec !== 'number') return null;
  const ms = Date.parse(`${localTime}:00Z`) - offsetSec * 1000; // the API gives local time plus the UTC offset
  return isNaN(ms) ? null : new Date(ms).toISOString();
}

export async function fetchForecast(lat: number, lon: number, signal?: AbortSignal): Promise<Forecast> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    '&current=temperature_2m,weather_code,wind_speed_10m' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max' +
    '&timezone=auto&forecast_days=14';
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Weather service responded with ${res.status}`);
  const j = await res.json();
  if (!j.daily?.time) throw new Error('Weather service returned an unexpected response');
  return {
    source: 'live',
    fetchedAt: observedAt(j.current?.time, j.utc_offset_seconds) ?? new Date().toISOString(),
    current: { tempC: j.current.temperature_2m, code: j.current.weather_code, windKmh: j.current.wind_speed_10m },
    daily: (j.daily.time as string[]).map((date, i) => ({
      date,
      code: j.daily.weather_code[i],
      maxC: j.daily.temperature_2m_max[i],
      minC: j.daily.temperature_2m_min[i],
      precipMm: j.daily.precipitation_sum[i] ?? 0,
      snowCm: j.daily.snowfall_sum[i] ?? 0,
      windKmh: j.daily.wind_speed_10m_max[i],
    })),
  };
}

export interface Place { name: string; lat: number; lon: number }

export async function searchPlaces(query: string): Promise<Place[]> {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&name=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('Location search is unavailable');
  const j = await res.json();
  return (j.results ?? []).map((r: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }) => ({
    name: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
    lat: r.latitude,
    lon: r.longitude,
  }));
}

/** Simulated forecast for demonstrations: a snowstorm lands on day +3 (the demo appointment). */
export function demoForecast(): Forecast {
  const pattern: Omit<DayForecast, 'date'>[] = [
    { code: 3, maxC: -4, minC: -11, precipMm: 0, snowCm: 0, windKmh: 14 },
    { code: 71, maxC: -6, minC: -12, precipMm: 1, snowCm: 1.2, windKmh: 18 },
    { code: 73, maxC: -5, minC: -10, precipMm: 3, snowCm: 4, windKmh: 26 },
    { code: 75, maxC: -7, minC: -14, precipMm: 11, snowCm: 18, windKmh: 42 },
    { code: 85, maxC: -12, minC: -21, precipMm: 2, snowCm: 3, windKmh: 30 },
    { code: 1, maxC: -14, minC: -24, precipMm: 0, snowCm: 0, windKmh: 12 },
    { code: 2, maxC: -8, minC: -17, precipMm: 0, snowCm: 0, windKmh: 10 },
  ];
  const daily = Array.from({ length: 14 }, (_, i) => ({ date: ymd(addDays(new Date(), i)), ...pattern[i % pattern.length] }));
  return { source: 'demo', fetchedAt: new Date().toISOString(), current: { tempC: -6, code: 3, windKmh: 15 }, daily };
}
