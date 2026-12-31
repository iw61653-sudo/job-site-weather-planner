import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import { join } from 'node:path';

const apiPort = Number(process.env.API_PORT ?? '3001');

function portOpen(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' }, () => {
      socket.end();
      resolve(true);
    });
    socket.on('error', () => resolve(false));
  });
}

export async function ensureApi(): Promise<void> {
  if (await portOpen(apiPort)) {
    return;
  }

  const root = process.cwd();
  const backendDir = join(root, 'backend');
  if (!existsSync(join(backendDir, 'node_modules'))) {
    const install = spawnSync('npm', ['install', '--prefix', backendDir], {
      cwd: root,
      stdio: 'inherit',
    });
    if (install.status !== 0) {
      throw new Error('Could not install the planner API packages.');
    }
  }

  const entry = join(backendDir, 'dist', 'main.js');
  if (!existsSync(entry)) {
    const build = spawnSync('npm', ['run', 'build', '--prefix', backendDir], {
      cwd: root,
      stdio: 'inherit',
    });
    if (build.status !== 0) {
      throw new Error('Could not build the planner API.');
    }
  }

  process.env.API_PORT = String(apiPort);
  if (!process.env.DATABASE_PATH) {
    process.env.DATABASE_PATH = join(backendDir, 'data', 'weather.db');
  }

  const require = createRequire(entry);
  const api = require(entry) as { startApi: () => Promise<unknown> };
  await api.startApi();
}
