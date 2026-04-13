import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const fixture = path.join(root, 'fixtures/meteor-app-full');
const meteorBinary = process.env.METEOR_BIN || path.join(process.env.HOME, '.meteor', 'meteor');

function cleanupFullAppRuns() {
  spawnSync('pkill', [
    '-f',
    `${meteorBinary} test --full-app --once --driver-package communitypackages:rstest`,
  ], {
    stdio: 'ignore',
  });
}

function runMeteor(expectedCode, extraEnv) {
  return new Promise((resolve, reject) => {
    cleanupFullAppRuns();

    const child = spawn(
      meteorBinary,
      ['test', '--full-app', '--once', '--driver-package', 'communitypackages:rstest'],
      {
        cwd: fixture,
        env: {
          ...process.env,
          PORT: '3000',
          ROOT_URL: 'http://127.0.0.1:3000/',
          METEOR_PACKAGE_DIRS: path.join(root, 'atmosphere'),
          COMMUNITYPACKAGES_RSTEST_REPO_ROOT: root,
          RSTEST_APP_ROOT: fixture,
          RSTEST_MODE: 'full-app',
          RSTEST_FULL_APP: '1',
          RSTEST_RUN_SERVER: '0',
          RSTEST_RUN_CLIENT: '1',
          ...extraEnv,
        },
        stdio: 'inherit',
      },
    );

    child.on('error', reject);
    child.on('exit', (code) => {
      cleanupFullAppRuns();

      if (code !== expectedCode) {
        reject(new Error(`Expected exit ${expectedCode} but got ${code}`));
        return;
      }

      resolve();
    });
  });
}

await runMeteor(0, {});
await runMeteor(1, {
  RSTEST_INCLUDE: 'tests/full-app/**/*.fail.test.js',
});
