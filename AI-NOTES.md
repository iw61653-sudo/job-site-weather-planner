# AI notes

This project was built with an AI coding agent, Grok Build, directed by Omar Lopez. Omar is responsible for the submitted work. The agent wrote the application code, tests, and docs in this repository. Omar should read the code before the interview and be ready to explain it.

## Tools and what they were used for

- **Grok Build cloud agent**: read the take-home PDF, created the repository, wrote the NestJS API, Next.js UI, SQL migration, seed data, tests, and documentation, ran the test suite, and checked the UI in a browser.
- **Open-Meteo**: used as the real forecast and geocoding service. No API key was added.
- **Playwright and Chrome**: used to exercise the board, filters, site page, and location search, and to capture the README screenshots.

No other AI coding assistant was used for this project.

## One thing the AI got wrong, and how it was caught

The first API test run failed with `no such table: job_sites`. The seed step ran before the migration had created the table.

NestJS calls `onModuleInit` hooks with `Promise.all`, so `SitesService` started seeding while `DatabaseService` was still applying migrations. The unit tests did not catch this, because they never open the database. The API test did, because it starts the real Nest app against a real SQLite file.

The fix was to make every database query wait until migrations finish. After that change, the API tests passed.

## One suggestion that was rejected, and why

During development, the Open-Meteo forecast endpoint returned HTTP 429, “Daily API request limit exceeded.” One option was to switch the live client to Open-Meteo’s historical forecast API, which was still answering. That was rejected. The assignment asks for the forecast API, and a historical endpoint is not a five-day forecast for upcoming work. The app keeps calling the forecast API, and when that call fails it shows a saved forecast or a clear missing state.

A second rejected idea was to put the rating limits in the React UI so the board could score days without the API. That was rejected because the rules belong on the server, in modules that can be unit tested without HTTP or a database.
