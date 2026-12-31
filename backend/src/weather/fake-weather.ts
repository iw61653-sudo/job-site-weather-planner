import { HourlyPoint } from '../ratings/types';
import { addLocalDays, localDateInZone } from '../ratings/aggregate';
import { NormalizedForecast, PlaceSuggestion } from './shape';

export function fakeForecast(siteId: string, timezone: string, now = new Date()): NormalizedForecast {
  const today = localDateInZone(now, timezone);
  const hours: HourlyPoint[] = [];
  const seed = hash(siteId);

  for (let day = 0; day < 5; day += 1) {
    const date = addLocalDays(today, day);
    for (let hour = 0; hour < 24; hour += 1) {
      const stamp = `${date}T${String(hour).padStart(2, '0')}:00`;
      const gustMph = 8 + ((seed + day * 3 + hour) % 24);
      const precipProbability = (seed + day * 11 + hour) % 90;
      const temperatureF = 28 + ((seed + day + hour) % 40);
      const weatherCode = (seed + day) % 17 === 0 && hour === 14 ? 95 : 2;
      hours.push({
        time: stamp,
        temperatureF,
        precipProbability,
        gustMph,
        weatherCode,
      });
    }
  }

  return { timezone, hours };
}

export function fakePlaces(query: string): PlaceSuggestion[] {
  const catalog: PlaceSuggestion[] = [
    {
      id: 'fake-springfield-il',
      name: 'Springfield',
      label: 'Springfield, Illinois, United States',
      latitude: 39.7817,
      longitude: -89.6501,
      timezone: 'America/Chicago',
      country: 'United States',
      admin1: 'Illinois',
    },
    {
      id: 'fake-springfield-mo',
      name: 'Springfield',
      label: 'Springfield, Missouri, United States',
      latitude: 37.209,
      longitude: -93.2923,
      timezone: 'America/Chicago',
      country: 'United States',
      admin1: 'Missouri',
    },
    {
      id: 'fake-austin',
      name: 'Austin',
      label: 'Austin, Texas, United States',
      latitude: 30.2672,
      longitude: -97.7431,
      timezone: 'America/Chicago',
      country: 'United States',
      admin1: 'Texas',
    },
  ];
  const needle = query.trim().toLowerCase();
  return catalog.filter((place) => place.label.toLowerCase().includes(needle) || place.name.toLowerCase().includes(needle));
}

function hash(value: string): number {
  let total = 0;
  for (const char of value) {
    total = (total + char.charCodeAt(0) * 17) % 997;
  }
  return total;
}
