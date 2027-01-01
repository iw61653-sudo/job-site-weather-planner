import { DaySummary, RatingResult, WorkType } from './types';

function mph(value: number): string {
  return `${trimNumber(value)} mph`;
}

function pct(value: number): string {
  return `${trimNumber(value)}%`;
}

function temp(value: number): string {
  return `${trimNumber(value)}°F`;
}

function trimNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function finish(stopReasons: string[], cautionReasons: string[]): RatingResult {
  if (stopReasons.length > 0) {
    return { rating: 'stop', reasons: [...stopReasons, ...cautionReasons] };
  }
  if (cautionReasons.length > 0) {
    return { rating: 'caution', reasons: cautionReasons };
  }
  return {
    rating: 'go',
    reasons: ['No caution or stop limits were reached for this work type.'],
  };
}

export function rateDay(workType: WorkType, day: DaySummary): RatingResult {
  const stopReasons: string[] = [];
  const cautionReasons: string[] = [];

  if (workType === 'roofing') {
    if (day.maxGustMph >= 30) {
      stopReasons.push(`Gusts of ${mph(day.maxGustMph)} meet the Stop limit of 30 mph.`);
    } else if (day.maxGustMph >= 20) {
      cautionReasons.push(`Gusts of ${mph(day.maxGustMph)} meet the Caution limit of 20 mph.`);
    }

    if (day.maxPrecipProbability >= 70) {
      stopReasons.push(
        `Rain chance of ${pct(day.maxPrecipProbability)} meets the Stop limit of 70%.`,
      );
    } else if (day.maxPrecipProbability >= 40) {
      cautionReasons.push(
        `Rain chance of ${pct(day.maxPrecipProbability)} meets the Caution limit of 40%.`,
      );
    }

    if (day.thunderstorm) {
      stopReasons.push('A thunderstorm is forecast, which is a Stop for roofing.');
    }
  }

  if (workType === 'concrete') {
    if (day.minTempF <= 32) {
      stopReasons.push(`Low of ${temp(day.minTempF)} meets the Stop limit of 32°F.`);
    } else if (day.minTempF <= 40) {
      cautionReasons.push(`Low of ${temp(day.minTempF)} meets the Caution limit of 40°F.`);
    }

    if (day.maxPrecipProbability >= 70) {
      stopReasons.push(
        `Rain chance of ${pct(day.maxPrecipProbability)} meets the Stop limit of 70%.`,
      );
    } else if (day.maxPrecipProbability >= 40) {
      cautionReasons.push(
        `Rain chance of ${pct(day.maxPrecipProbability)} meets the Caution limit of 40%.`,
      );
    }
  }

  if (workType === 'crane') {
    if (day.maxGustMph >= 25) {
      stopReasons.push(`Gusts of ${mph(day.maxGustMph)} meet the Stop limit of 25 mph.`);
    } else if (day.maxGustMph >= 15) {
      cautionReasons.push(`Gusts of ${mph(day.maxGustMph)} meet the Caution limit of 15 mph.`);
    }

    if (day.thunderstorm) {
      stopReasons.push('A thunderstorm is forecast, which is a Stop for crane work.');
    }
  }

  return finish(stopReasons, cautionReasons);
}
