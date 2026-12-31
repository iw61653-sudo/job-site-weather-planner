import { defineConfig } from '@playwright/test';

const dbPath = process.env.UI_TEST_DB ?? '/tmp/weather-planner-ui.db';

export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:3000',
    channel: 'chrome',
    trace: 'off',
  },
  webServer: [
    {
      command: 'npm run start',
      cwd: './backend',
      port: 3001,
      reuseExistingServer: false,
      env: {
        ...process.env,
        API_PORT: '3001',
        WEATHER_MODE: 'fake',
        WEATHER_FAIL_SITE_IDS: 'site-reykjavik',
        DATABASE_PATH: dbPath,
        SKIP_SEED: '',
      },
    },
    {
      command: 'npx next start --port 3000',
      cwd: '.',
      port: 3000,
      reuseExistingServer: false,
    },
  ],
});
