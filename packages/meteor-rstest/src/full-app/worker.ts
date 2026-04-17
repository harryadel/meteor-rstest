#!/usr/bin/env node

import path from 'node:path';

import { runFullAppSuite } from './runner.js';

function parseIncludeEnv() {
  return (process.env.RSTEST_INCLUDE || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function getWaitTimeoutMs() {
  const envValue = Number.parseInt(process.env.RSTEST_APP_WAIT_MS || '', 10);
  if (Number.isFinite(envValue)) {
    return envValue;
  }

  return 45_000;
}

async function main() {
  const cwd = process.env.RSTEST_APP_ROOT
    ? path.resolve(process.env.RSTEST_APP_ROOT)
    : process.cwd();
  const rootUrl = process.env.ROOT_URL ?? 'http://127.0.0.1:3000/';
  const exitCode = await runFullAppSuite({
    cwd,
    include: parseIncludeEnv(),
    rootUrl,
    waitTimeoutMs: getWaitTimeoutMs(),
  });

  process.exit(exitCode);
}

await main();
