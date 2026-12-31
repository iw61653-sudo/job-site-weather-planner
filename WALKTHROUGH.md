# Walkthrough for Omar

This is a plain-English guide for the interview. You will be asked to explain the code and make a small change live. Read this once, then open the files named below.

## What the app does

A contractor saves job sites. Each site has a name, a place, and a type of work: roofing, concrete, or crane work. The board shows every site and the next five days. Each day is Go, Caution, or Stop, with a reason.

The weather comes from Open-Meteo. The browser never talks to Open-Meteo. The NestJS API does.

## How a request moves through the app

1. You open [http://localhost:3000](http://localhost:3000). Next.js serves the board page in `frontend/app/page.tsx`.
2. The board, in `frontend/components/Board.tsx`, asks the API for the site list: `GET /api/sites`.
3. Next.js forwards `/api/*` to the NestJS server on port 3001. That rewrite is in `frontend/next.config.ts`.
4. NestJS receives the request in `backend/src/sites/sites.controller.ts` and reads sites from SQLite through `backend/src/db/database.service.ts`.
5. The board then asks for each site separately: `GET /api/sites/<id>/forecast`.
6. `backend/src/weather/weather.service.ts` checks the saved forecast in the `forecast_cache` table.
   - If the saved forecast is less than 30 minutes old, the API reuses it and does not call Open-Meteo.
   - Otherwise it calls Open-Meteo, checks the response shape in `backend/src/weather/shape.ts`, and saves the result.
   - If Open-Meteo is slow or down, the API returns the last saved forecast and marks it out of date. If nothing is saved, that one site says the forecast is missing. The other sites keep loading.
7. The API turns the hourly forecast into a rating and sends the rating, the reason, and the hourly details back to the browser.

Adding a site uses the same path in reverse. The form in `frontend/components/SiteForm.tsx` sends `POST /api/sites`. The server validates the body in `backend/src/sites/dto.ts` before anything is written.

Location search is `GET /api/geocode?q=...`. The API calls Open-Meteo’s geocoding service. The search box in `frontend/components/LocationSearch.tsx` ignores an older response if a newer search has already started.

## Where the rating rules live

The rules are in `backend/src/ratings/rate-day.ts`. That file does not import NestJS, the database, or `fetch`.

`backend/src/ratings/aggregate.ts` first reduces one local day to the worst values:

- highest gust
- highest chance of rain
- lowest temperature
- whether any hour is a thunderstorm, weather codes 95, 96, 97, or 99

For today, it uses only the remaining hours in the site’s time zone. For later days, it uses the full local day.

Then `rateDay` applies the limits:

- Roofing: Caution at 20 mph gusts or 40% rain. Stop at 30 mph, 70% rain, or any thunderstorm.
- Concrete: Caution at a low of 40°F or 40% rain. Stop at a low of 32°F or 70% rain.
- Crane work: Caution at 15 mph gusts. Stop at 25 mph or any thunderstorm.

If a day matches both Caution and Stop, the rating is Stop. The limits are inclusive: exactly 20 mph is already Caution.

The unit tests are in `backend/src/ratings/rate-day.spec.ts` and `backend/src/ratings/aggregate.spec.ts`.

## How the tests work

Run everything from the repo root with `npm test`.

- Unit tests check the rating limits, including values exactly on a limit.
- API tests start NestJS against a temporary SQLite file. They fake the weather service as down and check that a saved forecast comes back marked out of date.
- The UI test starts the built app with `WEATHER_MODE=fake` and `WEATHER_FAIL_SITE_IDS=site-reykjavik`. It checks that Reykjavik shows a failure and Austin still shows a rating.

The tests do not call the real weather service.

## Five small changes an interviewer might ask for

### 1. Change a roofing gust limit

Open `backend/src/ratings/rate-day.ts`. Find the roofing gust checks, the lines with `>= 20` and `>= 30`. Change the number, and update the reason text on the same lines.

Then update the matching expectations in `backend/src/ratings/rate-day.spec.ts`. Run `npm test`.

### 2. Change how long a forecast is reused

Open `backend/src/config.ts`. Change `CACHE_TTL_MS`. It is currently 30 minutes.

### 3. Change when an old forecast stops producing a rating

Open `backend/src/config.ts`. Change `RATING_MAX_AGE_MS`. It is currently 6 hours. The message that mentions 6 hours is in `backend/src/weather/weather.service.ts`.

### 4. Change the weather timeout

Open `backend/src/config.ts`. Change `DEFAULT_WEATHER_TIMEOUT_MS`. It is currently 5000 milliseconds. You can also set `WEATHER_TIMEOUT_MS` without editing code.

### 5. Add a new work type, for a live exercise

This is the larger small change. Do it in this order:

1. Add the new name to `WORK_TYPES` in `backend/src/ratings/types.ts`.
2. Add its Caution and Stop rules in `backend/src/ratings/rate-day.ts`.
3. Add a unit test in `backend/src/ratings/rate-day.spec.ts`.
4. The create/edit validator in `backend/src/sites/dto.ts` already reads `WORK_TYPES`, so the server will accept the new value after step 1.
5. Add the option to the form in `frontend/components/SiteForm.tsx`.
6. Add the label in `WORK_TYPE_LABELS` in `frontend/lib/types.ts`.
7. Add the filter option in `frontend/components/Board.tsx`.

If the interviewer only asks you to change a threshold, do change 1. It is the smallest and it shows that the rules are separate from the UI.

## Files worth opening during the interview

- `backend/src/ratings/rate-day.ts` — the rules
- `backend/src/weather/weather.service.ts` — cache, timeout fallback, and stale forecasts
- `backend/src/weather/shape.ts` — response checks
- `backend/src/sites/sites.controller.ts` — the API endpoints
- `frontend/components/Board.tsx` — independent site loading and URL filters
- `frontend/components/LocationSearch.tsx` — keyboard search and stale-response protection
