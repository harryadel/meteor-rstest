import { spawn } from 'node:child_process';
import path from 'node:path';

import { Meteor } from 'meteor/meteor';

import setArgs from './runtimeArgs';

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolveRepoRoot() {
  return process.env.COMMUNITYPACKAGES_RSTEST_REPO_ROOT ||
    path.resolve(process.cwd(), '..', '..');
}

function resolveRstestBinary() {
  return path.join(resolveRepoRoot(), 'node_modules', '.bin', 'rstest');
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
      [path.join(resolveRepoRoot(), 'scripts', 'run-full-app-suite.mjs')],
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
  let failures = 0;

  if (runnerOptions.runServer) {
    console.log('\n--- RUNNING RSTEST SERVER PROJECT ---\n');
    failures += await runProject('meteor-server', runtimeArgs);
  }

  if (runnerOptions.runClient) {
    console.log(
      `\n--- RUNNING RSTEST ${runnerOptions.fullApp ? 'FULL APP' : 'CLIENT'} PROJECT ---\n`,
    );
    failures += runnerOptions.fullApp
      ? await runFullAppProject(runtimeArgs)
      : await runProject(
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
