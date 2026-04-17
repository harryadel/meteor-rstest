import { spawn } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const fixture = path.join(root, 'fixtures/meteor-package-host');
const meteorBinary = process.env.METEOR_BIN || path.join(process.env.HOME, '.meteor', 'meteor');

function runMeteor(expectedCode, extraEnv) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      meteorBinary,
      [
        'test-packages',
        '--once',
        '--driver-package',
        'communitypackages:rstest',
        './packages/local-test-package',
      ],
      {
        cwd: fixture,
        env: {
          ...process.env,
          PORT: '3300',
          ROOT_URL: 'http://127.0.0.1:3300/',
          METEOR_PACKAGE_DIRS: path.join(root, 'packages', 'meteor-rstest', 'atmosphere'),
          COMMUNITYPACKAGES_RSTEST_REPO_ROOT: root,
          RSTEST_APP_ROOT: fixture,
          RSTEST_MODE: 'package',
          RSTEST_RUN_SERVER: '1',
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
  RSTEST_INCLUDE:
    'packages/local-test-package/tests/server/**/*.fail.test.js,packages/local-test-package/tests/client/**/*.fail.test.js',
});
