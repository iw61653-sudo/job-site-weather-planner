import { Injectable } from '@nestjs/common';
import { weatherTimeoutMs } from '../config';
import { NormalizedForecast, parseForecastResponse, parseGeocodeResponse, PlaceSuggestion } from './shape';

export class WeatherRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WeatherRequestError';
  }
}

@Injectable()
export class OpenMeteoClient {
  async fetchForecast(latitude: number, longitude: number, timezone: string): Promise<NormalizedForecast> {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', String(latitude));
    url.searchParams.set('longitude', String(longitude));
    url.searchParams.set(
      'hourly',
      'temperature_2m,precipitation_probability,wind_gusts_10m,weather_code',
    );
    url.searchParams.set('temperature_unit', 'fahrenheit');
    url.searchParams.set('wind_speed_unit', 'mph');
    url.searchParams.set('timezone', timezone || 'auto');
    url.searchParams.set('forecast_days', '5');

    const payload = await this.getJson(url);
    return parseForecastResponse(payload);
  }

  async searchPlaces(query: string): Promise<PlaceSuggestion[]> {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', query);
    url.searchParams.set('count', '8');
    url.searchParams.set('language', 'en');
    url.searchParams.set('format', 'json');
    const payload = await this.getJson(url);
    return parseGeocodeResponse(payload);
  }

  private async getJson(url: URL): Promise<unknown> {
    const timeoutMs = weatherTimeoutMs();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        throw new WeatherRequestError(`Weather service returned HTTP ${response.status}.`);
      }
      return (await response.json()) as unknown;
    } catch (error) {
      if (controller.signal.aborted) {
        throw new WeatherRequestError(`Weather service did not answer within ${timeoutMs} ms.`);
      }
      if (error instanceof WeatherRequestError) {
        throw error;
      }
      throw new WeatherRequestError('Weather service request failed.');
    } finally {
      clearTimeout(timer);
    }
  }
}
