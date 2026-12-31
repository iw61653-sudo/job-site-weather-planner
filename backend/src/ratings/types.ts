export const WORK_TYPES = ['roofing', 'concrete', 'crane'] as const;
export type WorkType = (typeof WORK_TYPES)[number];

export const RATINGS = ['go', 'caution', 'stop'] as const;
export type Rating = (typeof RATINGS)[number];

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

export interface RatingResult {
  rating: Rating;
  reasons: string[];
}

export function isWorkType(value: string): value is WorkType {
  return (WORK_TYPES as readonly string[]).includes(value);
}

export function isThunderstormCode(code: number): boolean {
  return code === 95 || code === 96 || code === 97 || code === 99;
}
