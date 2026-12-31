import { DaySummary, HourlyPoint, isThunderstormCode } from './types';

export function localDateInZone(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function localHourStamp(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const read = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${read('year')}-${read('month')}-${read('day')}T${read('hour')}:00`;
}

export function addLocalDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return utc.toISOString().slice(0, 10);
}

export function nextFiveLocalDates(now: Date, timeZone: string): string[] {
  const today = localDateInZone(now, timeZone);
  return [0, 1, 2, 3, 4].map((offset) => addLocalDays(today, offset));
}

export function hoursForDate(hours: HourlyPoint[], date: string): HourlyPoint[] {
  return hours.filter((hour) => hour.time.startsWith(date));
}

export function summarizeDay(
  hours: HourlyPoint[],
  date: string,
  now: Date,
  timeZone: string,
): DaySummary | null {
  const dayHours = hoursForDate(hours, date);
  if (dayHours.length === 0) {
    return null;
  }

  const today = localDateInZone(now, timeZone);
  let used = dayHours;
  let window: DaySummary['window'] = 'full-day';

  if (date === today) {
    const currentHour = localHourStamp(now, timeZone);
    const remaining = dayHours.filter((hour) => hour.time >= currentHour);
    if (remaining.length > 0) {
      used = remaining;
      window = 'remaining-today';
    }
  }

  return {
    date,
    maxGustMph: Math.max(...used.map((hour) => hour.gustMph)),
    maxPrecipProbability: Math.max(...used.map((hour) => hour.precipProbability)),
    minTempF: Math.min(...used.map((hour) => hour.temperatureF)),
    thunderstorm: used.some((hour) => isThunderstormCode(hour.weatherCode)),
    hoursUsed: used.length,
    window,
  };
}
