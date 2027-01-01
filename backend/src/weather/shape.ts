import { HourlyPoint } from '../ratings/types';

export interface NormalizedForecast {
  timezone: string;
  hours: HourlyPoint[];
}

export interface PlaceSuggestion {
  id: string;
  name: string;
  label: string;
  latitude: number;
  longitude: number;
  timezone: string;
  country: string | null;
  admin1: string | null;
}

export class WeatherShapeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WeatherShapeError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asNumberArray(value: unknown, field: string): Array<number | null> {
  if (!Array.isArray(value)) {
    throw new WeatherShapeError(`Forecast field ${field} is missing or not a list.`);
  }
  return value.map((item, index) => {
    if (item === null) {
      return null;
    }
    if (typeof item !== 'number' || !Number.isFinite(item)) {
      throw new WeatherShapeError(`Forecast field ${field}[${index}] is not a number.`);
    }
    return item;
  });
}

function asStringArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new WeatherShapeError(`Forecast field ${field} is missing or not a list of times.`);
  }
  return value as string[];
}

export function parseForecastResponse(payload: unknown): NormalizedForecast {
  if (!isRecord(payload)) {
    throw new WeatherShapeError('Forecast response was not an object.');
  }
  if (typeof payload.timezone !== 'string' || payload.timezone.length === 0) {
    throw new WeatherShapeError('Forecast response did not include a timezone.');
  }
  if (!isRecord(payload.hourly)) {
    throw new WeatherShapeError('Forecast response did not include hourly data.');
  }

  const time = asStringArray(payload.hourly.time, 'hourly.time');
  const temperature = asNumberArray(payload.hourly.temperature_2m, 'hourly.temperature_2m');
  const precip = asNumberArray(
    payload.hourly.precipitation_probability,
    'hourly.precipitation_probability',
  );
  const gusts = asNumberArray(payload.hourly.wind_gusts_10m, 'hourly.wind_gusts_10m');
  const codes = asNumberArray(payload.hourly.weather_code, 'hourly.weather_code');

  const lengths = [time.length, temperature.length, precip.length, gusts.length, codes.length];
  if (new Set(lengths).size !== 1 || time.length === 0) {
    throw new WeatherShapeError('Forecast hourly lists were empty or different lengths.');
  }

  const hours: HourlyPoint[] = [];
  for (let i = 0; i < time.length; i += 1) {
    const temperatureF = temperature[i];
    const precipProbability = precip[i];
    const gustMph = gusts[i];
    const weatherCode = codes[i];
    if (
      temperatureF === null ||
      precipProbability === null ||
      gustMph === null ||
      weatherCode === null
    ) {
      continue;
    }
    hours.push({
      time: time[i],
      temperatureF,
      precipProbability,
      gustMph,
      weatherCode,
    });
  }

  if (hours.length === 0) {
    throw new WeatherShapeError('Forecast hourly data had no usable hours.');
  }

  return { timezone: payload.timezone, hours };
}

export function parseCachedForecast(payload: unknown): NormalizedForecast {
  if (!isRecord(payload) || typeof payload.timezone !== 'string' || !Array.isArray(payload.hours)) {
    throw new WeatherShapeError('Saved forecast was not in the expected shape.');
  }
  const hours: HourlyPoint[] = payload.hours.map((item, index) => {
    if (!isRecord(item)) {
      throw new WeatherShapeError(`Saved forecast hour ${index} was not an object.`);
    }
    if (
      typeof item.time !== 'string' ||
      typeof item.temperatureF !== 'number' ||
      typeof item.precipProbability !== 'number' ||
      typeof item.gustMph !== 'number' ||
      typeof item.weatherCode !== 'number'
    ) {
      throw new WeatherShapeError(`Saved forecast hour ${index} was incomplete.`);
    }
    return {
      time: item.time,
      temperatureF: item.temperatureF,
      precipProbability: item.precipProbability,
      gustMph: item.gustMph,
      weatherCode: item.weatherCode,
    };
  });
  if (hours.length === 0) {
    throw new WeatherShapeError('Saved forecast had no hours.');
  }
  return { timezone: payload.timezone, hours };
}

function placeLabel(name: string, admin1: string | null, country: string | null): string {
  return [name, admin1, country].filter((part) => part && part.length > 0).join(', ');
}

export function parseGeocodeResponse(payload: unknown): PlaceSuggestion[] {
  if (!isRecord(payload)) {
    throw new WeatherShapeError('Location search response was not an object.');
  }
  if (payload.results === undefined) {
    return [];
  }
  if (!Array.isArray(payload.results)) {
    throw new WeatherShapeError('Location search results were not a list.');
  }

  const places: PlaceSuggestion[] = [];
  for (const item of payload.results) {
    if (!isRecord(item)) {
      continue;
    }
    if (
      typeof item.name !== 'string' ||
      typeof item.latitude !== 'number' ||
      typeof item.longitude !== 'number' ||
      typeof item.timezone !== 'string'
    ) {
      continue;
    }
    const country = typeof item.country === 'string' ? item.country : null;
    const admin1 = typeof item.admin1 === 'string' ? item.admin1 : null;
    const id =
      typeof item.id === 'number' || typeof item.id === 'string'
        ? String(item.id)
        : `${item.latitude},${item.longitude}`;
    places.push({
      id,
      name: item.name,
      label: placeLabel(item.name, admin1, country),
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone,
      country,
      admin1,
    });
  }
  return places;
}
