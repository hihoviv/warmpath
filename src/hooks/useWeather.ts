import { useCallback, useEffect, useState } from 'react';
import { demoForecast, fetchForecast, type DayForecast, type Forecast } from '../services/weather';
import { useStore } from '../store/AppStore';

// One shared cache so every page doesn't refetch. Live data is reused for 15 minutes.
const cache = new Map<string, { at: number; data: Forecast }>();
const TTL = 15 * 60 * 1000;

export function useWeather() {
  const { data: { settings } } = useStore();
  const { lat, lon } = settings.location;
  const key = `${lat},${lon}`;
  const demo = settings.weatherSource === 'demo';
  const [state, setState] = useState<{ forecast: Forecast | null; loading: boolean; error: string | null }>({ forecast: null, loading: !demo, error: null });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (demo) { setState({ forecast: demoForecast(), loading: false, error: null }); return; }
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL && nonce === 0) { setState({ forecast: hit.data, loading: false, error: null }); return; }
    const ctl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    fetchForecast(lat, lon, ctl.signal)
      .then((f) => { cache.set(key, { at: Date.now(), data: f }); setState({ forecast: f, loading: false, error: null }); })
      .catch((e: Error) => { if (e.name !== 'AbortError') setState({ forecast: null, loading: false, error: e.message || 'Could not reach the weather service' }); });
    return () => ctl.abort();
  }, [demo, key, lat, lon, nonce]);

  const retry = useCallback(() => { cache.delete(key); setNonce((n) => n + 1); }, [key]);
  const forDate = useCallback((date: string): DayForecast | undefined => state.forecast?.daily.find((d) => d.date === date), [state.forecast]);

  return { ...state, retry, forDate, demo };
}
