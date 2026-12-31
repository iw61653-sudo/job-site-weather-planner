'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  deleteSite,
  formatDayLabel,
  formatFetchedAt,
  getForecast,
  getSite,
  weatherLabel,
} from '@/lib/api';
import { JobSite, SiteForecast, WORK_TYPE_LABELS } from '@/lib/types';
import { AppHeader } from './AppHeader';
import { RatingBadge } from './RatingBadge';

export function SiteDetail({ siteId }: { siteId: string }) {
  const router = useRouter();
  const [site, setSite] = useState<JobSite | null>(null);
  const [siteError, setSiteError] = useState('');
  const [forecast, setForecast] = useState<SiteForecast | null>(null);
  const [forecastError, setForecastError] = useState('');
  const [loadingForecast, setLoadingForecast] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadSite = useCallback(async () => {
    setSiteError('');
    try {
      setSite(await getSite(siteId));
    } catch (error) {
      setSite(null);
      setSiteError(error instanceof Error ? error.message : 'This site could not be loaded.');
    }
  }, [siteId]);

  const loadForecast = useCallback(async () => {
    setLoadingForecast(true);
    setForecastError('');
    try {
      const next = await getForecast(siteId);
      setForecast(next);
      setSelectedDate((current) => current ?? next.days?.[0]?.date ?? null);
    } catch (error) {
      setForecast(null);
      setForecastError(error instanceof Error ? error.message : 'The forecast could not be loaded.');
    } finally {
      setLoadingForecast(false);
    }
  }, [siteId]);

  useEffect(() => {
    void loadSite();
    void loadForecast();
  }, [loadSite, loadForecast]);

  async function onDelete() {
    if (!window.confirm('Delete this job site?')) {
      return;
    }
    setDeleting(true);
    try {
      await deleteSite(siteId);
      router.push('/');
    } catch (error) {
      setDeleting(false);
      setSiteError(error instanceof Error ? error.message : 'The site could not be deleted.');
    }
  }

  if (siteError && !site) {
    return (
      <>
        <AppHeader title="Site unavailable" lede="The site record could not be loaded." />
        <div className="state" role="alert">
          <p>{siteError}</p>
          <button className="button" type="button" onClick={() => void loadSite()}>
            Retry
          </button>
        </div>
      </>
    );
  }

  if (!site) {
    return (
      <div className="state" role="status">
        Loading site…
      </div>
    );
  }

  const selectedDay = forecast?.days?.find((day) => day.date === selectedDate) ?? forecast?.days?.[0];

  return (
    <>
      <AppHeader
        title={site.name}
        lede={`${WORK_TYPE_LABELS[site.workType]} · ${site.location.label} · ${site.location.timezone}`}
        actionHref={`/sites/${site.id}/edit`}
        actionLabel="Edit site"
      />

      <div className="actions">
        <Link className="button secondary" href="/">
          Back to board
        </Link>
        <button className="button secondary" type="button" onClick={() => void onDelete()} disabled={deleting}>
          {deleting ? 'Deleting…' : 'Delete site'}
        </button>
      </div>

      {loadingForecast ? (
        <div className="state" role="status">
          Loading forecast details…
        </div>
      ) : null}

      {forecastError ? (
        <div className="state" role="alert">
          <p>{forecastError}</p>
          <button className="button" type="button" onClick={() => void loadForecast()}>
            Retry forecast
          </button>
        </div>
      ) : null}

      {forecast ? (
        <section className="panel" style={{ marginTop: 16 }}>
          <p className="status-line">
            <span className={`pill ${forecast.status}`}>
              {forecast.status === 'fresh'
                ? 'Fresh forecast'
                : forecast.status === 'stale'
                  ? 'Out of date'
                  : forecast.status === 'expired'
                    ? 'Too old to rate'
                    : 'No forecast'}
            </span>
            <span>Fetched {formatFetchedAt(forecast.fetchedAt)}</span>
          </p>
          {forecast.message ? <p>{forecast.message}</p> : null}
          {forecast.status !== 'fresh' ? (
            <button className="button secondary" type="button" onClick={() => void loadForecast()}>
              Retry forecast
            </button>
          ) : null}

          {forecast.days ? (
            <>
              <div className="day-list" style={{ marginTop: 16 }}>
                {forecast.days.map((day) => (
                  <button
                    key={day.date}
                    type="button"
                    className="day-row"
                    onClick={() => setSelectedDate(day.date)}
                    aria-pressed={selectedDay?.date === day.date}
                  >
                    <span className="day-name">{formatDayLabel(day.date)}</span>
                    <span>
                      <RatingBadge rating={day.rating} />
                      <span className="reason">{day.reasons.join(' ')}</span>
                    </span>
                  </button>
                ))}
              </div>

              {selectedDay ? (
                <div style={{ marginTop: 18 }}>
                  <h2>{formatDayLabel(selectedDay.date)} details</h2>
                  {selectedDay.summary ? (
                    <p>
                      Worst gust {selectedDay.summary.maxGustMph} mph · highest rain chance{' '}
                      {selectedDay.summary.maxPrecipProbability}% · low {selectedDay.summary.minTempF}°F ·{' '}
                      {selectedDay.summary.thunderstorm ? 'thunderstorm forecast' : 'no thunderstorm'} ·{' '}
                      {selectedDay.summary.window === 'remaining-today'
                        ? 'remaining hours of today'
                        : 'full local day'}
                    </p>
                  ) : null}
                  <div className="table-wrap">
                  <table className="hour-table">
                    <caption>
                      Hourly forecast in {site.location.timezone}.
                      {selectedDay.summary?.window === 'remaining-today'
                        ? ' Hours marked Already passed are shown for context and are not used in today’s rating.'
                        : ''}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Hour</th>
                        <th scope="col">Temp</th>
                        <th scope="col">Gusts</th>
                        <th scope="col">Rain chance</th>
                        <th scope="col">Conditions</th>
                        <th scope="col">Used in rating</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedDay.hours.map((hour) => {
                        const used =
                          selectedDay.summary?.window !== 'remaining-today' ||
                          hour.time >= currentLocalHour(site.location.timezone);
                        return (
                          <tr key={hour.time} className={used ? undefined : 'passed-hour'}>
                            <td>{hour.time.slice(11, 16)}</td>
                            <td>{hour.temperatureF}°F</td>
                            <td>{hour.gustMph} mph</td>
                            <td>{hour.precipProbability}%</td>
                            <td>{weatherLabel(hour.weatherCode)}</td>
                            <td>{used ? 'Yes' : 'Already passed'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <p>There is no saved forecast to show for this site.</p>
          )}
        </section>
      ) : null}
    </>
  );
}

function currentLocalHour(timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const read = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${read('year')}-${read('month')}-${read('day')}T${read('hour')}:00`;
}
