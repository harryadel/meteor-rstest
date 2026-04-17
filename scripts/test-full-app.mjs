import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const fixture = path.join(root, 'fixtures/meteor-app-full');
const cliPath = path.join(root, 'packages', 'meteor-rstest', 'dist', 'cli.js');
const meteorBinary = process.env.METEOR_BIN || path.join(process.env.HOME, '.meteor', 'meteor');
const settingsPath = path.join('tests', 'settings', 'test.settings.json');

function runProcess(command, args, expectedCode, extraEnv) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env: {
        ...process.env,
        PORT: '3000',
        ROOT_URL: 'http://127.0.0.1:3000/',
        ...extraEnv,
      },
      stdio: 'inherit',
    });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code !== expectedCode) {
        reject(new Error(`Expected exit ${expectedCode} but got ${code}`));
        return;
      }

      resolve();
    });
  });
}

if (!fs.existsSync(cliPath)) {
  await runProcess('npm', ['run', 'build'], 0, {});
}

const cliArgs = [
  cliPath,
  'full-app',
  '--app-root',
  fixture,
  '--port',
  '3000',
  '--settings',
  settingsPath,
  '--meteor-bin',
  meteorBinary,
  '--wait-timeout-ms',
  '45000',
];

await runProcess(process.execPath, cliArgs, 0, {});
await runProcess(process.execPath, cliArgs, 1, {
  RSTEST_INCLUDE: 'tests/full-app/**/*.fail.test.js',
});
