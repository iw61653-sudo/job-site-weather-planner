import { rateDay } from './rate-day';
import { DaySummary } from './types';

function day(overrides: Partial<DaySummary> = {}): DaySummary {
  return {
    date: '2026-06-01',
    maxGustMph: 10,
    maxPrecipProbability: 10,
    minTempF: 60,
    thunderstorm: false,
    hoursUsed: 24,
    window: 'full-day',
    ...overrides,
  };
}

describe('rateDay limits', () => {
  it('rates roofing Go just below each Caution limit', () => {
    expect(rateDay('roofing', day({ maxGustMph: 19.9, maxPrecipProbability: 39 })).rating).toBe(
      'go',
    );
  });

  it('rates roofing Caution exactly on gust and rain limits', () => {
    expect(rateDay('roofing', day({ maxGustMph: 20 })).rating).toBe('caution');
    expect(rateDay('roofing', day({ maxPrecipProbability: 40 })).rating).toBe('caution');
  });

  it('rates roofing Stop exactly on gust and rain limits, and for any thunderstorm', () => {
    expect(rateDay('roofing', day({ maxGustMph: 30 })).rating).toBe('stop');
    expect(rateDay('roofing', day({ maxPrecipProbability: 70 })).rating).toBe('stop');
    expect(rateDay('roofing', day({ thunderstorm: true })).rating).toBe('stop');
  });

  it('rates roofing Stop when a day matches both Caution and Stop', () => {
    const result = rateDay('roofing', day({ maxGustMph: 22, maxPrecipProbability: 70 }));
    expect(result.rating).toBe('stop');
    expect(result.reasons.some((reason) => reason.includes('Stop'))).toBe(true);
  });

  it('rates concrete Caution at a low of 40°F and Stop at 32°F', () => {
    expect(rateDay('concrete', day({ minTempF: 40.1, maxPrecipProbability: 10 })).rating).toBe(
      'go',
    );
    expect(rateDay('concrete', day({ minTempF: 40 })).rating).toBe('caution');
    expect(rateDay('concrete', day({ minTempF: 32.1 })).rating).toBe('caution');
    expect(rateDay('concrete', day({ minTempF: 32 })).rating).toBe('stop');
  });

  it('rates concrete rain limits on the exact percentages', () => {
    expect(rateDay('concrete', day({ maxPrecipProbability: 40 })).rating).toBe('caution');
    expect(rateDay('concrete', day({ maxPrecipProbability: 70 })).rating).toBe('stop');
  });

  it('rates crane Caution at 15 mph and Stop at 25 mph or a thunderstorm', () => {
    expect(rateDay('crane', day({ maxGustMph: 14.9 })).rating).toBe('go');
    expect(rateDay('crane', day({ maxGustMph: 15 })).rating).toBe('caution');
    expect(rateDay('crane', day({ maxGustMph: 24.9 })).rating).toBe('caution');
    expect(rateDay('crane', day({ maxGustMph: 25 })).rating).toBe('stop');
    expect(rateDay('crane', day({ thunderstorm: true, maxGustMph: 5 })).rating).toBe('stop');
  });

  it('returns a reason with every rating', () => {
    expect(rateDay('roofing', day()).reasons.length).toBeGreaterThan(0);
    expect(rateDay('concrete', day({ minTempF: 40 })).reasons[0]).toContain('40');
    expect(rateDay('crane', day({ maxGustMph: 25 })).reasons[0]).toContain('25');
  });
});
