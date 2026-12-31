import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const frontendPort = process.env.PORT ?? '3000';

const backend = spawn('npm', ['run', 'start'], {
  cwd: join(root, 'backend'),
  stdio: 'inherit',
  env: {
    ...process.env,
    API_PORT: process.env.API_PORT ?? '3001',
    DATABASE_PATH:
      process.env.DATABASE_PATH ?? join(root, 'backend', 'data', 'weather.db'),
  },
});

const frontend = spawn('npx', ['next', 'start', '--port', frontendPort], {
  cwd: join(root, 'frontend'),
  stdio: 'inherit',
  env: {
    ...process.env,
    API_ORIGIN: process.env.API_ORIGIN ?? 'http://127.0.0.1:3001',
  },
});

function shutdown() {
  backend.kill('SIGTERM');
  frontend.kill('SIGTERM');
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
