import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';

import { Meteor } from 'meteor/meteor';

import setArgs from './runtimeArgs';

function resolvePackageRoot() {
  return process.env.METEOR_RSTEST_PACKAGE_ROOT ||
    process.env.COMMUNITYPACKAGES_RSTEST_REPO_ROOT ||
    path.resolve(process.cwd(), '..', '..');
}

function resolveRstestBinary() {
  const candidates = [
    path.join(process.env.RSTEST_APP_ROOT || process.cwd(), 'node_modules', '.bin', 'rstest'),
    path.join(resolvePackageRoot(), 'node_modules', '.bin', 'rstest'),
  ];

  return candidates.find((candidate) => fs.existsSync(candidate)) || candidates[candidates.length - 1];
}

function buildArgs(project, include, namePattern) {
  const args = ['--config', 'rstest.config.ts', '--project', project];

  for (const pattern of include) {
    args.push('--include', pattern);
  }

  if (namePattern) {
    args.push('--testNamePattern', namePattern);
  }

  return args;
}

function runProject(project, runtimeArgs, extraEnv = {}) {
  const { manifest } = runtimeArgs;
  const args = buildArgs(
    project,
    manifest.filter.include || [],
    manifest.filter.namePattern,
  );

  return new Promise((resolve, reject) => {
    const child = spawn(resolveRstestBinary(), args, {
      cwd: process.env.RSTEST_APP_ROOT || process.cwd(),
      env: {
        ...process.env,
        ROOT_URL:
          process.env.ROOT_URL ||
          `http://127.0.0.1:${process.env.PORT || '3000'}/`,
        ...extraEnv,
      },
      stdio: 'inherit',
    });

    child.on('error', reject);
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

function runFullAppProject(runtimeArgs) {
  const include = (runtimeArgs.manifest.filter.include || []).join(',');

  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [path.join(resolvePackageRoot(), 'dist', 'full-app', 'worker.js')],
      {
        cwd: process.env.RSTEST_APP_ROOT || process.cwd(),
        env: {
          ...process.env,
          ROOT_URL:
            process.env.ROOT_URL ||
            `http://127.0.0.1:${process.env.PORT || '3000'}/`,
          RSTEST_INCLUDE: include,
        },
        stdio: 'inherit',
      },
    );

    child.on('error', reject);
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

async function start() {
  const runtimeArgs = setArgs();
  const { runnerOptions, manifest } = runtimeArgs;

  if (runnerOptions.fullApp) {
    console.log('\n--- RUNNING RSTEST FULL APP PROJECT ---\n');

    Meteor.defer(async () => {
      const failures = runnerOptions.runClient
        ? await runFullAppProject(runtimeArgs)
        : 0;

      if (!manifest.watch) {
        process.exit(failures > 0 ? 1 : 0);
      }
    });

    return;
  }

  let failures = 0;

  if (runnerOptions.runServer) {
    console.log('\n--- RUNNING RSTEST SERVER PROJECT ---\n');
    failures += await runProject('meteor-server', runtimeArgs);
  }

  if (runnerOptions.runClient) {
    console.log('\n--- RUNNING RSTEST CLIENT PROJECT ---\n');
    failures += await runProject(
      'meteor-client',
      runtimeArgs,
      {
        RSTEST_RUNTIME_MODE: manifest.mode,
      },
    );
  }

  if (!manifest.watch) {
    process.exit(failures > 0 ? 1 : 0);
  }
}

export { start };
