export const CACHE_TTL_MS = 30 * 60 * 1000;
export const RATING_MAX_AGE_MS = 6 * 60 * 60 * 1000;
export const DEFAULT_WEATHER_TIMEOUT_MS = 5000;

export function weatherTimeoutMs(): number {
  const raw = Number(process.env.WEATHER_TIMEOUT_MS);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_WEATHER_TIMEOUT_MS;
}

export function weatherDelayMs(): number {
  const raw = Number(process.env.WEATHER_DELAY_MS);
  return Number.isFinite(raw) && raw > 0 ? raw : 0;
}

export function weatherMode(): 'live' | 'fake' {
  return process.env.WEATHER_MODE === 'fake' ? 'fake' : 'live';
}

export function weatherFailAll(): boolean {
  return process.env.WEATHER_FAIL === '1' || process.env.WEATHER_FAIL === 'true';
}

export function weatherFailSiteIds(): Set<string> {
  return new Set(
    (process.env.WEATHER_FAIL_SITE_IDS ?? '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean),
  );
}

export function weatherForceStale(): boolean {
  return process.env.WEATHER_STALE === '1' || process.env.WEATHER_STALE === 'true';
}

export function apiPort(): number {
  const raw = Number(process.env.API_PORT ?? process.env.PORT_API);
  return Number.isFinite(raw) && raw > 0 ? raw : 3001;
}
