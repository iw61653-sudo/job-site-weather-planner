import { parseForecastResponse, parseGeocodeResponse, WeatherShapeError } from './shape';

describe('weather response shape checks', () => {
  it('accepts a complete hourly forecast', () => {
    const parsed = parseForecastResponse({
      timezone: 'America/Chicago',
      hourly: {
        time: ['2026-06-01T00:00'],
        temperature_2m: [70],
        precipitation_probability: [10],
        wind_gusts_10m: [12],
        weather_code: [1],
      },
    });
    expect(parsed.hours).toHaveLength(1);
    expect(parsed.hours[0].gustMph).toBe(12);
  });

  it('rejects a forecast with mismatched hourly lists', () => {
    expect(() =>
      parseForecastResponse({
        timezone: 'America/Chicago',
        hourly: {
          time: ['2026-06-01T00:00', '2026-06-01T01:00'],
          temperature_2m: [70],
          precipitation_probability: [10],
          wind_gusts_10m: [12],
          weather_code: [1],
        },
      }),
    ).toThrow(WeatherShapeError);
  });

  it('treats a geocoding response with no results as an empty list', () => {
    expect(parseGeocodeResponse({ generationtime_ms: 0.2 })).toEqual([]);
  });

  it('keeps places that include coordinates and a timezone', () => {
    const places = parseGeocodeResponse({
      results: [
        {
          id: 1,
          name: 'Springfield',
          latitude: 39.8,
          longitude: -89.6,
          timezone: 'America/Chicago',
          country: 'United States',
          admin1: 'Illinois',
        },
        { name: 'Broken' },
      ],
    });
    expect(places).toHaveLength(1);
    expect(places[0].label).toBe('Springfield, Illinois, United States');
  });
});
