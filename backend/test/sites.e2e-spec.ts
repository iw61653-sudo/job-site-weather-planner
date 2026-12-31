import { INestApplication } from '@nestjs/common';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { createApp } from '../src/main';

describe('job sites API', () => {
  let app: INestApplication;
  const dbPath = join(mkdtempSync(join(tmpdir(), 'weather-planner-')), 'test.db');

  beforeAll(async () => {
    process.env.DATABASE_PATH = dbPath;
    process.env.WEATHER_MODE = 'fake';
    delete process.env.DATABASE_URL;
    delete process.env.WEATHER_FAIL;
    delete process.env.WEATHER_FAIL_SITE_IDS;
    delete process.env.WEATHER_STALE;
    delete process.env.WEATHER_DELAY_MS;
    app = await createApp();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    delete process.env.WEATHER_FAIL;
    delete process.env.WEATHER_FAIL_SITE_IDS;
    delete process.env.WEATHER_STALE;
  });

  it('seeds at least 10 sites in the real database', async () => {
    const response = await request(app.getHttpServer()).get('/api/sites').expect(200);
    expect(response.body.length).toBeGreaterThanOrEqual(10);
    const zones = new Set(response.body.map((site: { location: { timezone: string } }) => site.location.timezone));
    expect(zones.size).toBeGreaterThanOrEqual(8);
  });

  it('returns field errors for invalid input and does not create a site', async () => {
    const before = await request(app.getHttpServer()).get('/api/sites').expect(200);
    const response = await request(app.getHttpServer())
      .post('/api/sites')
      .send({ name: '', workType: 'plumbing', location: { label: '' } })
      .expect(400);

    expect(response.body.errors.name).toBeTruthy();
    expect(response.body.errors.workType).toBeTruthy();
    const after = await request(app.getHttpServer()).get('/api/sites').expect(200);
    expect(after.body.length).toBe(before.body.length);
  });

  it('creates, edits, and deletes a site', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/sites')
      .send({
        name: 'Test yard roof',
        workType: 'roofing',
        location: {
          label: 'Austin, Texas, United States',
          latitude: 30.2672,
          longitude: -97.7431,
          timezone: 'America/Chicago',
          country: 'United States',
          admin1: 'Texas',
        },
      })
      .expect(201);

    const id = created.body.id as string;
    const updated = await request(app.getHttpServer())
      .put(`/api/sites/${id}`)
      .send({
        name: 'Test yard crane',
        workType: 'crane',
        location: created.body.location,
      })
      .expect(200);
    expect(updated.body.workType).toBe('crane');

    await request(app.getHttpServer()).delete(`/api/sites/${id}`).expect(200);
    await request(app.getHttpServer()).get(`/api/sites/${id}`).expect(404);
  });

  it('returns a saved forecast marked out of date when the weather service is down', async () => {
    const fresh = await request(app.getHttpServer()).get('/api/sites/site-austin/forecast').expect(200);
    expect(fresh.body.status).toBe('fresh');
    expect(fresh.body.days).toHaveLength(5);
    expect(fresh.body.days[0].rating).toMatch(/go|caution|stop/);

    process.env.WEATHER_FAIL = '1';
    const stale = await request(app.getHttpServer()).get('/api/sites/site-austin/forecast').expect(200);
    expect(stale.body.status).toBe('stale');
    expect(stale.body.fetchedAt).toBe(fresh.body.fetchedAt);
    expect(stale.body.message).toMatch(/saved forecast/i);
    expect(stale.body.days[0].rating).toMatch(/go|caution|stop/);
  });

  it('keeps other sites working when one site has no forecast and the service is down', async () => {
    process.env.WEATHER_FAIL_SITE_IDS = 'site-reykjavik';
    const failed = await request(app.getHttpServer()).get('/api/sites/site-reykjavik/forecast').expect(200);
    expect(failed.body.status).toBe('missing');
    expect(failed.body.days).toBeNull();

    const other = await request(app.getHttpServer()).get('/api/sites/site-tokyo/forecast').expect(200);
    expect(other.body.status).toBe('fresh');
    expect(other.body.days).toHaveLength(5);
  });
});
