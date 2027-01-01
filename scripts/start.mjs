import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const frontendPort = process.env.PORT ?? '3000';

const frontend = spawn('npx', ['next', 'start', '--port', frontendPort], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});

function shutdown() {
  frontend.kill('SIGTERM');
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

frontend.on('exit', (code) => {
  process.exit(code ?? 0);
});
