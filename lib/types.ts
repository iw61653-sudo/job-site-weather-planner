export type WorkType = 'roofing' | 'concrete' | 'crane';
export type Rating = 'go' | 'caution' | 'stop';
export type ForecastStatus = 'fresh' | 'stale' | 'expired' | 'missing';

export interface JobSite {
  id: string;
  name: string;
  workType: WorkType;
  location: {
    label: string;
    latitude: number;
    longitude: number;
    timezone: string;
    country: string | null;
    admin1: string | null;
  };
  createdAt: string;
  updatedAt: string;
}

export interface HourlyPoint {
  time: string;
  temperatureF: number;
  precipProbability: number;
  gustMph: number;
  weatherCode: number;
}

export interface DaySummary {
  date: string;
  maxGustMph: number;
  maxPrecipProbability: number;
  minTempF: number;
  thunderstorm: boolean;
  hoursUsed: number;
  window: 'remaining-today' | 'full-day';
}

export interface RatedDay {
  date: string;
  rating: Rating | null;
  reasons: string[];
  summary: DaySummary | null;
  hours: HourlyPoint[];
}

export interface SiteForecast {
  siteId: string;
  status: ForecastStatus;
  fetchedAt: string | null;
  timezone: string;
  message: string | null;
  days: RatedDay[] | null;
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

export interface FieldErrors {
  [field: string]: string;
}

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
  roofing: 'Roofing',
  concrete: 'Concrete',
  crane: 'Crane work',
};

export const RATING_LABELS: Record<Rating, string> = {
  go: 'Go',
  caution: 'Caution',
  stop: 'Stop',
};
