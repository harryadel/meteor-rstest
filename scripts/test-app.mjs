import { spawn } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const fixture = path.join(root, 'fixtures/meteor-app-rspack');
const clientOnly = process.argv.includes('--client-only');
const meteorBinary = process.env.METEOR_BIN || path.join(process.env.HOME, '.meteor', 'meteor');

function runMeteor(expectedCode, extraEnv) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      meteorBinary,
      ['test', '--once', '--driver-package', 'communitypackages:rstest'],
      {
        cwd: fixture,
        env: {
          ...process.env,
          PORT: '3100',
          ROOT_URL: 'http://127.0.0.1:3100/',
          METEOR_PACKAGE_DIRS: path.join(root, 'packages', 'meteor-rstest', 'atmosphere'),
          COMMUNITYPACKAGES_RSTEST_REPO_ROOT: root,
          RSTEST_APP_ROOT: fixture,
          RSTEST_MODE: 'server',
          RSTEST_RUN_SERVER: clientOnly ? '0' : '1',
          RSTEST_RUN_CLIENT: '1',
          ...extraEnv,
        },
        stdio: 'inherit',
      },
    );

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

await runMeteor(0, {});
await runMeteor(1, {
  RSTEST_INCLUDE: clientOnly
    ? 'tests/client/**/*.fail.test.js'
    : 'tests/server/**/*.fail.test.js,tests/client/**/*.fail.test.js',
});
