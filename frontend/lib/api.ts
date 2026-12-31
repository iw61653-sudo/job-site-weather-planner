import { FieldErrors, JobSite, PlaceSuggestion, SiteForecast } from './types';

export class ApiError extends Error {
  status: number;
  fieldErrors: FieldErrors;

  constructor(message: string, status: number, fieldErrors: FieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function parseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError('The server returned a response that was not JSON.', response.status);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError('Could not reach the planner API. Check that the backend is running.', 0);
  }

  const body = await parseJson(response);
  if (!response.ok) {
    const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
    const fieldErrors =
      record.errors && typeof record.errors === 'object' ? (record.errors as FieldErrors) : {};
    const message =
      typeof record.message === 'string' ? record.message : 'The request could not be completed.';
    throw new ApiError(message, response.status, fieldErrors);
  }
  return body as T;
}

export function listSites(): Promise<JobSite[]> {
  return request<JobSite[]>('/api/sites');
}

export function getSite(id: string): Promise<JobSite> {
  return request<JobSite>(`/api/sites/${id}`);
}

export function getForecast(id: string): Promise<SiteForecast> {
  return request<SiteForecast>(`/api/sites/${id}/forecast`);
}

export function createSite(payload: unknown): Promise<JobSite> {
  return request<JobSite>('/api/sites', { method: 'POST', body: JSON.stringify(payload) });
}

export function updateSite(id: string, payload: unknown): Promise<JobSite> {
  return request<JobSite>(`/api/sites/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

export function deleteSite(id: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/sites/${id}`, { method: 'DELETE' });
}

export async function searchPlaces(query: string, signal: AbortSignal): Promise<PlaceSuggestion[]> {
  const response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`, { signal });
  const body = await parseJson(response);
  if (!response.ok) {
    const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
    const message =
      typeof record.message === 'string' ? record.message : 'Location search failed.';
    throw new ApiError(message, response.status);
  }
  const record = body as { results?: PlaceSuggestion[] };
  return record.results ?? [];
}

export function formatFetchedAt(iso: string | null): string {
  if (!iso) {
    return 'never';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString();
}

export function formatDayLabel(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function weatherLabel(code: number): string {
  const labels: Record<number, string> = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Rime fog',
    51: 'Light drizzle',
    53: 'Drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Snow',
    75: 'Heavy snow',
    80: 'Rain showers',
    81: 'Rain showers',
    82: 'Violent rain showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with hail',
    97: 'Heavy thunderstorm',
    99: 'Thunderstorm with heavy hail',
  };
  return labels[code] ?? `Weather code ${code}`;
}
