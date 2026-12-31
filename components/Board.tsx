'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatDayLabel, formatFetchedAt, getForecast, listSites } from '@/lib/api';
import { JobSite, Rating, SiteForecast, WORK_TYPE_LABELS, WorkType } from '@/lib/types';
import { AppHeader } from './AppHeader';
import { RatingBadge } from './RatingBadge';

type ForecastState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; forecast: SiteForecast };

const RATINGS: Rating[] = ['go', 'caution', 'stop'];
const WORK_TYPES: WorkType[] = ['roofing', 'concrete', 'crane'];

export function Board() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ratingFilter = parseRating(searchParams.get('rating'));
  const workFilter = parseWork(searchParams.get('work'));

  const [sites, setSites] = useState<JobSite[] | null>(null);
  const [listError, setListError] = useState('');
  const [forecasts, setForecasts] = useState<Record<string, ForecastState>>({});

  const loadSites = useCallback(async () => {
    setListError('');
    setSites(null);
    try {
      const nextSites = await listSites();
      setSites(nextSites);
    } catch (error) {
      setSites([]);
      setListError(error instanceof Error ? error.message : 'The site list could not be loaded.');
    }
  }, []);

  const loadForecast = useCallback(async (siteId: string) => {
    setForecasts((current) => ({ ...current, [siteId]: { kind: 'loading' } }));
    try {
      const forecast = await getForecast(siteId);
      setForecasts((current) => ({ ...current, [siteId]: { kind: 'ready', forecast } }));
    } catch (error) {
      setForecasts((current) => ({
        ...current,
        [siteId]: {
          kind: 'error',
          message: error instanceof Error ? error.message : 'This site forecast could not be loaded.',
        },
      }));
    }
  }, []);

  useEffect(() => {
    void loadSites();
  }, [loadSites]);

  useEffect(() => {
    if (!sites) {
      return;
    }
    for (const site of sites) {
      void loadForecast(site.id);
    }
  }, [sites, loadForecast]);

  const visibleSites = useMemo(() => {
    if (!sites) {
      return [];
    }
    return sites.filter((site) => {
      if (workFilter && site.workType !== workFilter) {
        return false;
      }
      if (!ratingFilter) {
        return true;
      }
      const state = forecasts[site.id];
      if (!state || state.kind !== 'ready' || !state.forecast.days) {
        return true;
      }
      return state.forecast.days.some((day) => day.rating === ratingFilter);
    });
  }, [sites, workFilter, ratingFilter, forecasts]);

  function updateFilter(key: 'rating' | 'work', value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    const query = next.toString();
    router.push(query ? `/?${query}` : '/');
  }

  return (
    <>
      <AppHeader
        title="This week’s board"
        lede="Each site loads on its own. A slow or failed forecast stays on that card and does not block the rest of the board."
        actionHref="/sites/new"
        actionLabel="Add site"
      />

      <form className="panel filters" onSubmit={(event) => event.preventDefault()}>
        <div>
          <label htmlFor="rating-filter">Filter by rating</label>
          <select
            id="rating-filter"
            value={ratingFilter ?? ''}
            onChange={(event) => updateFilter('rating', event.target.value)}
          >
            <option value="">Any rating</option>
            <option value="go">Go</option>
            <option value="caution">Caution</option>
            <option value="stop">Stop</option>
          </select>
        </div>
        <div>
          <label htmlFor="work-filter">Filter by type of work</label>
          <select
            id="work-filter"
            value={workFilter ?? ''}
            onChange={(event) => updateFilter('work', event.target.value)}
          >
            <option value="">Any work type</option>
            <option value="roofing">Roofing</option>
            <option value="concrete">Concrete</option>
            <option value="crane">Crane work</option>
          </select>
        </div>
        <button
          className="button secondary"
          type="button"
          onClick={() => router.push('/')}
        >
          Clear filters
        </button>
      </form>

      {sites === null ? (
        <div className="state" role="status">
          Loading job sites…
        </div>
      ) : null}

      {listError ? (
        <div className="state" role="alert">
          <p>{listError}</p>
          <button className="button" type="button" onClick={() => void loadSites()}>
            Retry loading sites
          </button>
        </div>
      ) : null}

      {sites && sites.length === 0 && !listError ? (
        <div className="state">
          <p>No job sites yet. Add the first site to start planning the week.</p>
          <Link className="button" href="/sites/new">
            Add site
          </Link>
        </div>
      ) : null}

      {sites && sites.length > 0 && visibleSites.length === 0 ? (
        <div className="state">
          <p>No sites match these filters.</p>
          <button className="button secondary" type="button" onClick={() => router.push('/')}>
            Clear filters
          </button>
        </div>
      ) : null}

      {visibleSites.length > 0 ? (
        <div className="board-head" aria-hidden="true">
          <span>Site</span>
          {(visibleSites[0] && forecasts[visibleSites[0].id]?.kind === 'ready'
            ? (forecasts[visibleSites[0].id] as { kind: 'ready'; forecast: SiteForecast }).forecast.days
            : null)?.map((day) => <span key={day.date}>{formatDayLabel(day.date)}</span>) ??
            [0, 1, 2, 3, 4].map((index) => <span key={index}>Day {index + 1}</span>)}
        </div>
      ) : null}

      {visibleSites.map((site) => (
        <SiteBoardCard
          key={site.id}
          site={site}
          state={forecasts[site.id] ?? { kind: 'loading' }}
          onRetry={() => void loadForecast(site.id)}
        />
      ))}
    </>
  );
}

function SiteBoardCard({
  site,
  state,
  onRetry,
}: {
  site: JobSite;
  state: ForecastState;
  onRetry: () => void;
}) {
  return (
    <article className="site-card" data-site-id={site.id}>
      <div className="site-card desktop">
        <SiteSummary site={site} state={state} onRetry={onRetry} />
        <DayCells state={state} />
      </div>
      <div className="site-card mobile" style={{ border: 0, padding: 0, margin: 0, boxShadow: 'none' }}>
        <SiteSummary site={site} state={state} onRetry={onRetry} />
        <MobileDays state={state} />
      </div>
    </article>
  );
}

function SiteSummary({
  site,
  state,
  onRetry,
}: {
  site: JobSite;
  state: ForecastState;
  onRetry: () => void;
}) {
  return (
    <div>
      <h2>
        <Link href={`/sites/${site.id}`}>{site.name}</Link>
      </h2>
      <p className="site-meta">
        {WORK_TYPE_LABELS[site.workType]} · {site.location.label} · {site.location.timezone}
      </p>
      <ForecastStatus state={state} onRetry={onRetry} />
    </div>
  );
}

function ForecastStatus({ state, onRetry }: { state: ForecastState; onRetry: () => void }) {
  if (state.kind === 'loading') {
    return (
      <p className="status-line" role="status">
        Loading forecast…
      </p>
    );
  }
  if (state.kind === 'error') {
    return (
      <div className="status-line" role="alert">
        <span className="pill missing">Forecast failed</span>
        <span>{state.message}</span>
        <button className="button secondary" type="button" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }

  const { forecast } = state;
  if (forecast.status === 'missing') {
    return (
      <div className="status-line" role="alert">
        <span className="pill missing">No forecast</span>
        <span>{forecast.message}</span>
        <button className="button secondary" type="button" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <p className="status-line">
      <span className={`pill ${forecast.status}`}>
        {forecast.status === 'fresh'
          ? 'Fresh forecast'
          : forecast.status === 'stale'
            ? 'Out of date'
            : 'Too old to rate'}
      </span>
      <span>Fetched {formatFetchedAt(forecast.fetchedAt)}</span>
      {forecast.status !== 'fresh' ? (
        <button className="button secondary" type="button" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </p>
  );
}

function DayCells({ state }: { state: ForecastState }) {
  if (state.kind !== 'ready' || !state.forecast.days) {
    return (
      <>
        {[0, 1, 2, 3, 4].map((index) => (
          <div className="day-cell" key={index}>
            <RatingBadge rating={null} />
          </div>
        ))}
      </>
    );
  }

  return (
    <>
      {state.forecast.days.map((day) => (
        <div className="day-cell" key={day.date}>
          <RatingBadge rating={day.rating} />
          <p className="reason">{day.reasons[0]}</p>
        </div>
      ))}
    </>
  );
}

function MobileDays({ state }: { state: ForecastState }) {
  if (state.kind === 'loading') {
    return <p className="reason">Waiting for this site’s forecast.</p>;
  }
  if (state.kind !== 'ready' || !state.forecast.days) {
    return <p className="reason">No day ratings to show until a forecast loads.</p>;
  }
  return (
    <div className="day-list">
      {state.forecast.days.map((day) => (
        <div className="day-row" key={day.date}>
          <div className="day-name">{formatDayLabel(day.date)}</div>
          <div>
            <RatingBadge rating={day.rating} />
            <p className="reason">{day.reasons[0]}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function parseRating(value: string | null): Rating | null {
  return value && RATINGS.includes(value as Rating) ? (value as Rating) : null;
}

function parseWork(value: string | null): WorkType | null {
  return value && WORK_TYPES.includes(value as WorkType) ? (value as WorkType) : null;
}
