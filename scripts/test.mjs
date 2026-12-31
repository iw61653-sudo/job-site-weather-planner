import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function run(command, args, cwd, env = {}) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

rmSync('/tmp/weather-planner-ui.db', { force: true });

run('npm', ['run', 'test:unit'], join(root, 'backend'), { WEATHER_MODE: 'fake' });
run('npm', ['run', 'test:api'], join(root, 'backend'), { WEATHER_MODE: 'fake' });
run('npm', ['run', 'build'], join(root, 'backend'));
run('npm', ['run', 'build'], join(root, 'frontend'));
run('npx', ['playwright', 'test'], join(root, 'frontend'), { WEATHER_MODE: 'fake' });
