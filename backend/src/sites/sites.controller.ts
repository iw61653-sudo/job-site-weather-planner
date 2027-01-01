import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { WeatherService } from '../weather/weather.service';
import { CreateSiteDto, UpdateSiteDto } from './dto';
import { SitesService } from './sites.service';

@Controller('sites')
export class SitesController {
  constructor(
    private readonly sites: SitesService,
    private readonly weather: WeatherService,
  ) {}

  @Get()
  list() {
    return this.sites.list();
  }

  @Post()
  create(@Body() dto: CreateSiteDto) {
    return this.sites.create(dto);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.sites.get(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateSiteDto) {
    return this.sites.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.sites.remove(id);
    return { ok: true };
  }

  @Get(':id/forecast')
  async forecast(@Param('id') id: string) {
    const site = await this.sites.get(id);
    return this.weather.getSiteForecast({
      id: site.id,
      workType: site.workType,
      latitude: site.location.latitude,
      longitude: site.location.longitude,
      timezone: site.location.timezone,
    });
  }
}
