import { Module } from '@nestjs/common';
import { DatabaseService } from './db/database.service';
import { GeocodeController } from './geocode/geocode.controller';
import { SitesController } from './sites/sites.controller';
import { SitesService } from './sites/sites.service';
import { OpenMeteoClient } from './weather/open-meteo.client';
import { WeatherService } from './weather/weather.service';

@Module({
  controllers: [SitesController, GeocodeController],
  providers: [DatabaseService, SitesService, WeatherService, OpenMeteoClient],
})
export class AppModule {}
