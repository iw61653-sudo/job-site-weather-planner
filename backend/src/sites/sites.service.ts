import { BadRequestException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DatabaseService } from '../db/database.service';
import { SEED_SITES } from '../db/seed';
import { isWorkType, WorkType } from '../ratings/types';
import { WeatherService } from '../weather/weather.service';
import { CreateSiteDto } from './dto';

export interface JobSite {
  id: string;
  name: string;
  workType: WorkType;
  location: {
    label: string;
    latitude: number;
    longitude: number;
    timezone: string;
    country: string | null;
    admin1: string | null;
  };
  createdAt: string;
  updatedAt: string;
}

interface SiteRow {
  [key: string]: unknown;
  id: string;
  name: string;
  work_type: string;
  location_label: string;
  latitude: number;
  longitude: number;
  timezone: string;
  country: string | null;
  admin1: string | null;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class SitesService implements OnModuleInit {
  constructor(
    private readonly db: DatabaseService,
    private readonly weather: WeatherService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedIfEmpty();
  }

  async list(): Promise<JobSite[]> {
    const rows = await this.db.all<SiteRow>('SELECT * FROM job_sites ORDER BY name ASC');
    return rows.map(toSite);
  }

  async get(id: string): Promise<JobSite> {
    const row = await this.db.get<SiteRow>('SELECT * FROM job_sites WHERE id = ?', [id]);
    if (!row) {
      throw new NotFoundException('That job site was not found.');
    }
    return toSite(row);
  }

  async create(dto: CreateSiteDto): Promise<JobSite> {
    const site = this.normalize(randomUUID(), dto, new Date().toISOString(), new Date().toISOString());
    await this.insert(site);
    return site;
  }

  async update(id: string, dto: CreateSiteDto): Promise<JobSite> {
    const existing = await this.get(id);
    const updated = this.normalize(id, dto, existing.createdAt, new Date().toISOString());
    await this.db.run(
      `UPDATE job_sites
       SET name = ?, work_type = ?, location_label = ?, latitude = ?, longitude = ?, timezone = ?, country = ?, admin1 = ?, updated_at = ?
       WHERE id = ?`,
      [
        updated.name,
        updated.workType,
        updated.location.label,
        updated.location.latitude,
        updated.location.longitude,
        updated.location.timezone,
        updated.location.country,
        updated.location.admin1,
        updated.updatedAt,
        id,
      ],
    );

    const locationChanged =
      existing.location.latitude !== updated.location.latitude ||
      existing.location.longitude !== updated.location.longitude ||
      existing.location.timezone !== updated.location.timezone;
    if (locationChanged) {
      await this.weather.clearCache(id);
    }
    return updated;
  }

  async remove(id: string): Promise<void> {
    await this.get(id);
    await this.weather.clearCache(id);
    await this.db.run('DELETE FROM job_sites WHERE id = ?', [id]);
  }

  private async seedIfEmpty(): Promise<void> {
    if (process.env.SKIP_SEED === '1') {
      return;
    }
    const row = await this.db.get<{ count: number | string }>('SELECT COUNT(*) AS count FROM job_sites');
    if (Number(row?.count ?? 0) > 0) {
      return;
    }
    const now = new Date().toISOString();
    for (const seed of SEED_SITES) {
      await this.insert({
        id: seed.id,
        name: seed.name,
        workType: seed.workType,
        location: {
          label: seed.locationLabel,
          latitude: seed.latitude,
          longitude: seed.longitude,
          timezone: seed.timezone,
          country: seed.country,
          admin1: seed.admin1,
        },
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  private async insert(site: JobSite): Promise<void> {
    await this.db.run(
      `INSERT INTO job_sites
        (id, name, work_type, location_label, latitude, longitude, timezone, country, admin1, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        site.id,
        site.name,
        site.workType,
        site.location.label,
        site.location.latitude,
        site.location.longitude,
        site.location.timezone,
        site.location.country,
        site.location.admin1,
        site.createdAt,
        site.updatedAt,
      ],
    );
  }

  private normalize(id: string, dto: CreateSiteDto, createdAt: string, updatedAt: string): JobSite {
    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: { name: 'Enter a site name.' },
      });
    }
    if (!isValidTimeZone(dto.location.timezone)) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: { 'location.timezone': 'Choose a location with a valid time zone.' },
      });
    }
    return {
      id,
      name,
      workType: dto.workType,
      location: {
        label: dto.location.label.trim(),
        latitude: dto.location.latitude,
        longitude: dto.location.longitude,
        timezone: dto.location.timezone,
        country: dto.location.country?.trim() || null,
        admin1: dto.location.admin1?.trim() || null,
      },
      createdAt,
      updatedAt,
    };
  }
}

function toSite(row: SiteRow): JobSite {
  if (!isWorkType(row.work_type)) {
    throw new Error(`Stored work type ${row.work_type} is not valid.`);
  }
  return {
    id: row.id,
    name: row.name,
    workType: row.work_type,
    location: {
      label: row.location_label,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      timezone: row.timezone,
      country: row.country,
      admin1: row.admin1,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}
