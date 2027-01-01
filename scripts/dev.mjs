import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const backend = spawn('npm', ['run', 'start:dev'], {
  cwd: join(root, 'backend'),
  stdio: 'inherit',
  env: {
    ...process.env,
    API_PORT: process.env.API_PORT ?? '3001',
    DATABASE_PATH: process.env.DATABASE_PATH ?? join(root, 'backend', 'data', 'weather.db'),
  },
});

const frontend = spawn('npx', ['next', 'dev', '--port', '3000'], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});

function shutdown() {
  backend.kill('SIGTERM');
  frontend.kill('SIGTERM');
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

backend.on('exit', (code) => {
  if (code && code !== 0) {
    frontend.kill('SIGTERM');
    process.exit(code);
  }
});
