import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const fixtures = [
  'fixtures/meteor-app-rspack',
  'fixtures/meteor-app-full',
  'fixtures/meteor-package-host',
];

for (const fixture of fixtures) {
  const fixtureDir = path.join(root, fixture);
  fs.mkdirSync(path.join(fixtureDir, 'test-results'), { recursive: true });

  const result = spawnSync('npm', ['install'], {
    cwd: fixtureDir,
    stdio: 'inherit',
  });

  if (result.status !== 0) {
    throw new Error(`npm install failed in ${fixture}`);
  }
}

console.log('Fixtures are ready.');
