import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { WeatherService } from '../weather/weather.service';

@Controller('geocode')
export class GeocodeController {
  constructor(private readonly weather: WeatherService) {}

  @Get()
  async search(@Query('q') q?: string) {
    const query = (q ?? '').trim();
    if (query.length < 2) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: { q: 'Type at least 2 characters to search for a place.' },
      });
    }
    if (query.length > 80) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: { q: 'Search text can be at most 80 characters.' },
      });
    }
    try {
      const results = await this.weather.searchPlaces(query);
      return { results };
    } catch {
      throw new BadRequestException({
        message: 'Location search failed',
        errors: { q: 'Location search is unavailable right now. Try again.' },
      });
    }
  }
}
