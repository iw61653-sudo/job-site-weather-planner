import { Injectable } from '@nestjs/common';
import {
  CACHE_TTL_MS,
  RATING_MAX_AGE_MS,
  weatherDelayMs,
  weatherFailAll,
  weatherFailSiteIds,
  weatherForceStale,
  weatherMode,
  weatherTimeoutMs,
} from '../config';
import { DatabaseService } from '../db/database.service';
import { nextFiveLocalDates, summarizeDay } from '../ratings/aggregate';
import { rateDay } from '../ratings/rate-day';
import { DaySummary, HourlyPoint, Rating, WorkType } from '../ratings/types';
import { fakeForecast, fakePlaces } from './fake-weather';
import { OpenMeteoClient, WeatherRequestError } from './open-meteo.client';
import { NormalizedForecast, parseCachedForecast, PlaceSuggestion } from './shape';

export type ForecastStatus = 'fresh' | 'stale' | 'expired' | 'missing';

export interface RatedDay {
  date: string;
  rating: Rating | null;
  reasons: string[];
  summary: DaySummary | null;
  hours: HourlyPoint[];
}

export interface SiteForecastResponse {
  siteId: string;
  status: ForecastStatus;
  fetchedAt: string | null;
  timezone: string;
  message: string | null;
  days: RatedDay[] | null;
}

interface CacheRow {
  [key: string]: unknown;
  site_id: string;
  payload: string;
  fetched_at: string;
}

interface CachedForecast {
  forecast: NormalizedForecast;
  fetchedAt: string;
}

interface SiteWeatherInput {
  id: string;
  workType: WorkType;
  latitude: number;
  longitude: number;
  timezone: string;
}

@Injectable()
export class WeatherService {
  constructor(
    private readonly db: DatabaseService,
    private readonly openMeteo: OpenMeteoClient,
  ) {}

  async searchPlaces(query: string): Promise<PlaceSuggestion[]> {
    await this.applyDelay();
    if (weatherFailAll()) {
      throw new WeatherRequestError('Weather service request failed.');
    }
    if (weatherMode() === 'fake') {
      return fakePlaces(query);
    }
    return this.openMeteo.searchPlaces(query);
  }

  async getSiteForecast(site: SiteWeatherInput, now = new Date()): Promise<SiteForecastResponse> {
    const cached = await this.readCache(site.id);
    const cacheAge = cached ? now.getTime() - Date.parse(cached.fetchedAt) : null;
    const cacheIsFresh = cacheAge !== null && cacheAge < CACHE_TTL_MS;

    if (weatherForceStale()) {
      if (cached) {
        return this.fromCache(site, cached, now, 'stale');
      }
      try {
        const fetched = await this.fetchAndStore(site, now);
        return this.fromCache(site, fetched, now, 'stale');
      } catch (error) {
        return this.missing(site, error);
      }
    }

    if (cacheIsFresh && cached && !this.shouldFail(site.id)) {
      return this.fromCache(site, cached, now, 'fresh');
    }

    try {
      const fetched = await this.fetchAndStore(site, now);
      return this.fromCache(site, fetched, now, 'fresh');
    } catch (error) {
      if (cached) {
        const age = now.getTime() - Date.parse(cached.fetchedAt);
        const status = age > RATING_MAX_AGE_MS ? 'expired' : 'stale';
        return this.fromCache(site, cached, now, status);
      }
      return this.missing(site, error);
    }
  }

  async clearCache(siteId: string): Promise<void> {
    await this.db.run('DELETE FROM forecast_cache WHERE site_id = ?', [siteId]);
  }

  private async fetchAndStore(site: SiteWeatherInput, now: Date): Promise<CachedForecast> {
    await this.applyDelay();
    if (this.shouldFail(site.id)) {
      throw new WeatherRequestError('Weather service request failed.');
    }

    const forecast =
      weatherMode() === 'fake'
        ? fakeForecast(site.id, site.timezone, now)
        : await this.openMeteo.fetchForecast(site.latitude, site.longitude, site.timezone);

    const fetchedAt = now.toISOString();
    const payload = JSON.stringify(forecast);
    await this.db.run(
      `INSERT INTO forecast_cache (site_id, payload, fetched_at) VALUES (?, ?, ?)
       ON CONFLICT(site_id) DO UPDATE SET payload = excluded.payload, fetched_at = excluded.fetched_at`,
      [site.id, payload, fetchedAt],
    );
    return { forecast, fetchedAt };
  }

  private async readCache(siteId: string): Promise<CachedForecast | null> {
    const row = await this.db.get<CacheRow>(
      'SELECT site_id, payload, fetched_at FROM forecast_cache WHERE site_id = ?',
      [siteId],
    );
    if (!row) {
      return null;
    }
    try {
      return {
        forecast: parseCachedForecast(JSON.parse(row.payload) as unknown),
        fetchedAt: row.fetched_at,
      };
    } catch {
      await this.clearCache(siteId);
      return null;
    }
  }

  private fromCache(
    site: SiteWeatherInput,
    cached: CachedForecast,
    now: Date,
    status: Exclude<ForecastStatus, 'missing'>,
  ): SiteForecastResponse {
    const dates = nextFiveLocalDates(now, site.timezone);
    const includeRatings = status !== 'expired';
    const days: RatedDay[] = dates.map((date) => {
      const summary = summarizeDay(cached.forecast.hours, date, now, site.timezone);
      const hours = cached.forecast.hours.filter((hour) => hour.time.startsWith(date));
      if (!summary) {
        return {
          date,
          rating: null,
          reasons: ['No hourly forecast was available for this local day.'],
          summary: null,
          hours,
        };
      }
      if (!includeRatings) {
        return {
          date,
          rating: null,
          reasons: ['This saved forecast is too old to rate.'],
          summary,
          hours,
        };
      }
      const rated = rateDay(site.workType, summary);
      const reasons =
        summary.window === 'remaining-today'
          ? ['Today uses the remaining hours in this site’s local time.', ...rated.reasons]
          : rated.reasons;
      return { date, rating: rated.rating, reasons, summary, hours };
    });

    const message =
      status === 'fresh'
        ? null
        : status === 'stale'
          ? `Showing a saved forecast from ${cached.fetchedAt} because a fresh forecast could not be loaded.`
          : `The saved forecast from ${cached.fetchedAt} is more than 6 hours old, so ratings are hidden.`;

    return {
      siteId: site.id,
      status,
      fetchedAt: cached.fetchedAt,
      timezone: site.timezone,
      message,
      days,
    };
  }

  private missing(site: SiteWeatherInput, error: unknown): SiteForecastResponse {
    const detail = error instanceof Error ? error.message : 'Weather service request failed.';
    return {
      siteId: site.id,
      status: 'missing',
      fetchedAt: null,
      timezone: site.timezone,
      message: `No forecast is available for this site. ${detail}`,
      days: null,
    };
  }

  private shouldFail(siteId: string): boolean {
    return weatherFailAll() || weatherFailSiteIds().has(siteId);
  }

  private async applyDelay(): Promise<void> {
    const delayMs = weatherDelayMs();
    if (delayMs <= 0) {
      return;
    }
    const timeoutMs = weatherTimeoutMs();
    if (delayMs > timeoutMs) {
      await sleep(timeoutMs);
      throw new WeatherRequestError(`Weather service did not answer within ${timeoutMs} ms.`);
    }
    await sleep(delayMs);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
