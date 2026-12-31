# Job Site Weather Planner

A full-stack planner for a trades contractor. Save job sites, then read a Go, Caution, or Stop rating for each of the next five local days.

These limits are made up for the take-home exercise. They are not safety guidance.

## Live demo

The hosted demo at [https://weather-planner.apps.grok.bot](https://weather-planner.apps.grok.bot) is private and requires Grok Bot sign-in. Reviewers should run the app locally with the setup steps below. A demo can also be shared on request.

Screenshots in this README were taken with `WEATHER_MODE=fake`. During development, this environment’s Open-Meteo forecast quota returned HTTP 429. The app still calls the real forecast API in normal runs, and a failed forecast is shown as missing or out of date.

![Desktop board with Go, Caution, and Stop ratings](docs/screenshots/board-desktop.png)

![Phone board with stacked site cards](docs/screenshots/board-phone.png)

![Site page with rating reasons and hourly details](docs/screenshots/site-detail.png)

![Location search showing two places named Springfield](docs/screenshots/location-search.png)

## Stack

- TypeScript on the frontend and backend
- Next.js React frontend
- NestJS backend API
- SQLite database, with SQL migrations in `backend/migrations`
- Open-Meteo forecast and geocoding APIs. Neither needs an API key.

The browser never calls Open-Meteo. Next.js rewrites `/api/*` to the NestJS server.

## Setup from a fresh clone

You need Node.js 22.5 or newer. Node 24 is fine. SQLite comes from Node’s built-in `node:sqlite` module, so you do not need to install MySQL, PostgreSQL, or a separate SQLite package.

```bash
git clone <this-repo-url>
cd <this-repo>
npm install
npm install --prefix backend
npm run build
npm start
```

Then open [http://localhost:3000](http://localhost:3000).

For local development with reload:

```bash
npm install
npm install --prefix backend
npm run dev
```

The API listens on port 3001. The web app listens on port 3000. On first start, the API creates `backend/data/weather.db`, applies migrations, and seeds 12 sites in different cities and time zones.

Optional environment variables are listed in `.env.example`.

## Tests

From the repo root:

```bash
npm test
```

That command runs:

1. Unit tests for the rating rules, including values exactly on a limit
2. API tests against a real SQLite database, with the weather service faked as down
3. A Playwright UI test where one site fails and the other sites still load

The test command does not call the real weather service. It sets `WEATHER_MODE=fake`.

## Seeing slow, failed, and out-of-date forecasts

Restart the API with one of these variables:

```bash
# Slow weather calls. A delay longer than the timeout becomes a failed request.
WEATHER_DELAY_MS=8000 WEATHER_TIMEOUT_MS=5000 npm run dev

# Every weather call fails. Sites with a saved forecast show it as out of date.
WEATHER_FAIL=1 npm run dev

# Only one site fails. The rest of the board still loads.
WEATHER_FAIL_SITE_IDS=site-reykjavik npm run dev

# Show saved forecasts as out of date without waiting 30 minutes.
WEATHER_STALE=1 npm run dev
```

A forecast is reused for 30 minutes. After that, the API tries Open-Meteo again. If that call fails and a saved forecast exists, the board marks it out of date and shows when it was fetched.

## Open decisions

### How old can a saved forecast be before ratings stop?

A saved forecast can still produce a rating for 6 hours. After 6 hours, the site page still shows the saved hourly numbers, marked too old to rate, and the Go / Caution / Stop rating is hidden. Six hours is long enough to ride out a short outage, and short enough that a contractor is not sent out on yesterday’s weather.

### Should today’s rating count weather from earlier in the day?

No. Today’s rating uses the remaining hours in the site’s own local time, starting with the current hour. Earlier hours already happened. The site page still lists those hours and marks them “Already passed,” so the rating and the table can be compared.

## Decisions and rejected alternatives

### SQLite instead of MySQL

MySQL is a plus for this assignment, but a fresh clone would then need a running MySQL server, a database user, and a matching connection string. That setup is easy to get wrong. SQLite keeps setup to Node and `npm install`. The schema still lives in SQL migration files. If `DATABASE_URL` is set, the same API can talk to PostgreSQL, which is useful for a hosted demo. The rejected alternative was requiring MySQL for every local run.

### One forecast request per site

The board loads the site list, then asks for each site’s forecast on its own. A slow or failed site stays on its own card. The rejected alternative was one `/board` response that waited for every forecast. That would make one bad site hold up the whole page.

### Pure rating modules

Go / Caution / Stop rules live in `backend/src/ratings`. Those files do not import NestJS, SQL, or `fetch`. The rejected alternative was putting the limits in the React UI or in the controller. That would make the rules harder to unit test and easier to apply inconsistently.

## What was cut, and what comes next

The core assignment is in place. No stretch item was added.

Cut or left for later:

- Best-day suggestion for each site
- Sharing one in-flight weather request when several people open an empty board at once
- A CI workflow
- MySQL as the default local database

Next useful work:

- Retry Open-Meteo once before falling back to a saved forecast
- Let a reviewer force one site to be slow while the others stay fast, from the UI
- Add authentication if this becomes a multi-crew tool

## Project layout

- `backend/src/ratings` — rating rules and day summaries
- `backend/src/weather` — Open-Meteo client, response checks, cache, and failure handling
- `backend/src/sites` — job site create, edit, list, and delete
- `backend/migrations` — SQL schema
- `app`, `components`, and `lib` — board, site page, and add/edit form
- `WALKTHROUGH.md` — plain-English guide for a live code walkthrough
- `AI-NOTES.md` — how AI was used on this project
