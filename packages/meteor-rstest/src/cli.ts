#!/usr/bin/env node

import { once } from 'node:events';
import { spawn } from 'node:child_process';
import path from 'node:path';

import { runFullAppSuite } from './full-app/runner.js';

interface FullAppCliOptions {
  appRoot?: string;
  include: string[];
  meteorArgs: string[];
  meteorBinary?: string;
  port?: string;
  rootUrl?: string;
  settings?: string;
  waitTimeoutMs?: number;
}

function printHelp() {
  console.log(`meteor-rstest

Usage:
  meteor-rstest full-app [options] [-- <extra meteor args>]

Options:
  --app-root <path>        Meteor app root directory (default: current directory)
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
  const meteorBinary =
    options.meteorBinary ??
    process.env.METEOR_BIN ??
    path.join(process.env.HOME || '', '.meteor', 'meteor');

  const meteorArgs = ['run', '--port', port];
  if (settings) {
    meteorArgs.push('--settings', settings);
  }
  meteorArgs.push(...options.meteorArgs);

  const meteorChild = spawn(meteorBinary, meteorArgs, {
    cwd,
    env: {
      ...process.env,
      PORT: port,
      ROOT_URL: rootUrl,
    },
    stdio: 'inherit',
  });

  let requestedShutdown = false;
  let meteorExited = false;
  let meteorExitCode = 0;

  meteorChild.on('exit', (code) => {
    meteorExited = true;
    meteorExitCode = code ?? 1;
  });

  let runnerExitCode = 1;

  try {
    runnerExitCode = await runFullAppSuite({
      cwd,
      include: options.include,
      rootUrl,
      waitTimeoutMs,
    });
  } finally {
    if (!meteorExited) {
      requestedShutdown = true;
      meteorChild.kill('SIGINT');
      await once(meteorChild, 'exit');
    }
  }

  if (meteorExited && !requestedShutdown && meteorExitCode !== 0) {
    return meteorExitCode;
  }

  return runnerExitCode;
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
