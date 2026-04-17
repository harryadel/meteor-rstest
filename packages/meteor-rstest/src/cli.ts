#!/usr/bin/env node

import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';

import { prepareTemporaryApp } from './full-app/temp-app.js';

interface FullAppCliOptions {
  appRoot?: string;
  clientBootstrapModule?: string;
  include: string[];
  meteorArgs: string[];
  meteorBinary?: string;
  port?: string;
  rootUrl?: string;
  serverBootstrapModule?: string;
  settings?: string;
  waitTimeoutMs?: number;
}

function printHelp() {
  console.log(`meteor-rstest

Usage:
  meteor-rstest full-app [options] [-- <extra meteor args>]

Options:
  --app-root <path>        Meteor app root directory (default: current directory)
  --client-bootstrap <id>  Client module to import before starting the full-app harness
  --server-bootstrap <id>  Server module to import before starting the full-app harness
  --port <port>            Meteor app port (default: 3100)
  --root-url <url>         Root URL to wait on and test against
  --settings <path>        Path to a Meteor settings file
  --include <pattern>      Include a specific full-app test file or glob
  --wait-timeout-ms <ms>   HTTP readiness timeout before the suite fails
  --meteor-bin <path>      Override the Meteor binary path
  -h, --help               Show this help
`);
}

function consumeValue(args: string[], flag: string) {
  const value = args.shift();
  if (!value) {
    throw new Error(`Expected a value after ${flag}`);
  }

  return value;
}

function parseIncludeEnv() {
  return (process.env.RSTEST_INCLUDE || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function getWaitTimeoutMs(options: FullAppCliOptions) {
  if (typeof options.waitTimeoutMs === 'number' && Number.isFinite(options.waitTimeoutMs)) {
    return options.waitTimeoutMs;
  }

  const envValue = Number.parseInt(process.env.RSTEST_APP_WAIT_MS || '', 10);
  if (Number.isFinite(envValue)) {
    return envValue;
  }

  return 45_000;
}

function resolvePackageRoot() {
  return path.resolve(new URL('..', import.meta.url).pathname);
}

function mergeMeteorPackageDirs(packageRoot: string) {
  const bundledPackageDir = path.join(packageRoot, 'atmosphere');
  const existing = (process.env.METEOR_PACKAGE_DIRS || '')
    .split(path.delimiter)
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (!fs.existsSync(bundledPackageDir)) {
    throw new Error(`Bundled Meteor package directory not found at ${bundledPackageDir}`);
  }

  return [...new Set([bundledPackageDir, ...existing])].join(path.delimiter);
}

function parseArgs(argv: string[]) {
  const args = [...argv];
  const command = args.shift();

  if (!command || command === '-h' || command === '--help') {
    printHelp();
    return { command: null, options: null };
  }

  if (command !== 'full-app') {
    throw new Error(`Unknown command "${command}"`);
  }

  const options: FullAppCliOptions = {
    include: parseIncludeEnv(),
    meteorArgs: [],
  };

  while (args.length > 0) {
    const flag = args.shift();
    if (!flag) {
      break;
    }

    if (flag === '--') {
      options.meteorArgs.push(...args);
      break;
    }

    switch (flag) {
      case '--app-root':
        options.appRoot = consumeValue(args, flag);
        break;
      case '--client-bootstrap':
        options.clientBootstrapModule = consumeValue(args, flag);
        break;
      case '--server-bootstrap':
        options.serverBootstrapModule = consumeValue(args, flag);
        break;
      case '--include':
        options.include.push(consumeValue(args, flag));
        break;
      case '--meteor-bin':
        options.meteorBinary = consumeValue(args, flag);
        break;
      case '--port':
        options.port = consumeValue(args, flag);
        break;
      case '--root-url':
        options.rootUrl = consumeValue(args, flag);
        break;
      case '--settings':
        options.settings = consumeValue(args, flag);
        break;
      case '--wait-timeout-ms':
        options.waitTimeoutMs = Number.parseInt(consumeValue(args, flag), 10);
        break;
      case '-h':
      case '--help':
        printHelp();
        return { command: null, options: null };
      default:
        throw new Error(`Unknown option "${flag}"`);
    }
  }

  return { command, options };
}

async function runFullAppCommand(options: FullAppCliOptions) {
  const cwd = path.resolve(options.appRoot ?? process.cwd());
  const port = options.port ?? process.env.PORT ?? '3100';
  const rootUrl = options.rootUrl ?? process.env.ROOT_URL ?? `http://127.0.0.1:${port}/`;
  const settings = options.settings ? path.resolve(cwd, options.settings) : null;
  const waitTimeoutMs = getWaitTimeoutMs(options);
  const packageRoot = resolvePackageRoot();
  const meteorBinary =
    options.meteorBinary ??
    process.env.METEOR_BIN ??
    path.join(process.env.HOME || '', '.meteor', 'meteor');
  const preparedApp = prepareTemporaryApp({
    appRoot: cwd,
    clientBootstrapModule: options.clientBootstrapModule,
    serverBootstrapModule: options.serverBootstrapModule,
  });
  const meteorAppRoot = preparedApp?.meteorAppRoot ?? cwd;

  const meteorArgs = ['test', '--full-app', '--driver-package', 'communitypackages:rstest', '--port', port, '--once'];
  if (settings) {
    meteorArgs.push('--settings', settings);
  }
  meteorArgs.push(...options.meteorArgs);

  const includePatterns = options.include.join(',');

  return await new Promise<number>((resolve, reject) => {
    const meteorChild = spawn(meteorBinary, meteorArgs, {
      cwd: meteorAppRoot,
      env: {
        ...process.env,
        COMMUNITYPACKAGES_RSTEST_REPO_ROOT: packageRoot,
        METEOR_PACKAGE_DIRS: mergeMeteorPackageDirs(packageRoot),
        METEOR_RSTEST_PACKAGE_ROOT: packageRoot,
        PORT: port,
        ROOT_URL: rootUrl,
        RSTEST_APP_ROOT: cwd,
        RSTEST_APP_WAIT_MS: String(waitTimeoutMs),
        RSTEST_FULL_APP: '1',
        RSTEST_INCLUDE: includePatterns,
        RSTEST_MODE: 'full-app',
        RSTEST_RUN_CLIENT: '1',
        RSTEST_RUN_SERVER: '0',
      },
      stdio: 'inherit',
    });

    meteorChild.on('error', (error) => {
      preparedApp?.cleanup();
      reject(error);
    });
    meteorChild.on('exit', (code) => {
      preparedApp?.cleanup();
      resolve(code ?? 1);
    });
  });
}

async function main() {
  try {
    const { command, options } = parseArgs(process.argv.slice(2));
    if (!command || !options) {
      process.exit(0);
    }

    if (command === 'full-app') {
      process.exit(await runFullAppCommand(options));
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

await main();
