import { nextFiveLocalDates, summarizeDay } from './aggregate';
import { HourlyPoint } from './types';

function hour(time: string, overrides: Partial<HourlyPoint> = {}): HourlyPoint {
  return {
    time,
    temperatureF: 55,
    precipProbability: 10,
    gustMph: 8,
    weatherCode: 1,
    ...overrides,
  };
}

describe('summarizeDay', () => {
  const hours: HourlyPoint[] = [
    hour('2026-06-01T08:00', { gustMph: 28, precipProbability: 80, weatherCode: 95, temperatureF: 50 }),
    hour('2026-06-01T15:00', { gustMph: 12, precipProbability: 10, weatherCode: 1, temperatureF: 62 }),
    hour('2026-06-01T16:00', { gustMph: 14, precipProbability: 20, weatherCode: 2, temperatureF: 60 }),
    hour('2026-06-02T09:00', { gustMph: 18, precipProbability: 30, temperatureF: 48 }),
  ];

  it('uses only the remaining hours of today in the site time zone', () => {
    const now = new Date('2026-06-01T20:30:00.000Z'); // 15:30 in Chicago
    const summary = summarizeDay(hours, '2026-06-01', now, 'America/Chicago');
    expect(summary).not.toBeNull();
    expect(summary?.window).toBe('remaining-today');
    expect(summary?.maxGustMph).toBe(14);
    expect(summary?.maxPrecipProbability).toBe(20);
    expect(summary?.thunderstorm).toBe(false);
    expect(summary?.minTempF).toBe(60);
  });

  it('uses the worst value of a future day', () => {
    const now = new Date('2026-06-01T20:30:00.000Z');
    const summary = summarizeDay(hours, '2026-06-02', now, 'America/Chicago');
    expect(summary?.window).toBe('full-day');
    expect(summary?.maxGustMph).toBe(18);
    expect(summary?.minTempF).toBe(48);
  });

  it('builds five local dates from the site calendar', () => {
    const now = new Date('2026-06-01T20:30:00.000Z');
    expect(nextFiveLocalDates(now, 'America/Chicago')).toEqual([
      '2026-06-01',
      '2026-06-02',
      '2026-06-03',
      '2026-06-04',
      '2026-06-05',
    ]);
  });
});
