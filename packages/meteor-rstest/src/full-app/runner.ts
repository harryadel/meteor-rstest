import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { minimatch } from 'minimatch';
import { chromium } from 'playwright';

import { waitForHttpReady } from '../browser/index.js';

export interface RunFullAppSuiteOptions {
  browser?: 'chromium';
  cwd?: string;
  include?: string[];
  rootUrl?: string;
  waitTimeoutMs?: number;
}

function walk(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(fullPath));
      continue;
    }

    files.push(fullPath);
  }

  return files;
}

function normalizePattern(pattern: string) {
  return pattern.replaceAll(path.sep, '/');
}

function hasGlob(pattern: string) {
  return /[*?[\]{}()!+@]/.test(pattern);
}

function matchesPattern(relative: string, pattern: string) {
  const normalizedPattern = normalizePattern(pattern);
  const normalizedRelative = normalizePattern(relative);

  if (hasGlob(normalizedPattern)) {
    return minimatch(normalizedRelative, normalizedPattern, { dot: true });
  }

  return (
    normalizedRelative === normalizedPattern ||
    normalizedRelative.endsWith(`/${normalizedPattern}`) ||
    path.basename(normalizedRelative) === normalizedPattern
  );
}

function isRunnableTestFile(file: string) {
  return file.endsWith('.js') || file.endsWith('.mjs') || file.endsWith('.cjs');
}

export function resolveFullAppTestFiles(cwd: string, includePatterns: string[] = []) {
  const baseDir = path.join(cwd, 'tests', 'full-app');
  if (!fs.existsSync(baseDir)) {
    return [];
  }

  const allFiles = walk(baseDir).filter(isRunnableTestFile);

  if (includePatterns.length === 0) {
    return allFiles.filter((file) => /(?:^|\/)[^/]+\.pass\.test\.[cm]?js$/.test(normalizePattern(file)));
  }

  return allFiles.filter((file) => {
    const relative = path.relative(cwd, file);
    return includePatterns.some((pattern) => matchesPattern(relative, pattern));
  });
}

export async function runFullAppSuite(options: RunFullAppSuiteOptions = {}) {
  const cwd = options.cwd ?? process.cwd();
  const rootUrl = options.rootUrl ?? process.env.ROOT_URL ?? 'http://127.0.0.1:3200/';
  const waitTimeoutMs = options.waitTimeoutMs ?? 45_000;
  const includePatterns = options.include ?? [];
  const testFiles = resolveFullAppTestFiles(cwd, includePatterns);

  if (testFiles.length === 0) {
    console.log('No full-app tests matched.');
    return 0;
  }

  await waitForHttpReady(rootUrl, waitTimeoutMs);
  const browser = await chromium.launch();
  let failures = 0;

  for (const file of testFiles) {
    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(waitTimeoutMs);
    page.setDefaultTimeout(waitTimeoutMs);
    const module = await import(pathToFileURL(file).href);
    const label = normalizePattern(path.relative(cwd, file));

    console.log(`Running full-app test: ${label}`);

    try {
      await module.default({
        browser,
        page,
        rootUrl,
      });
      console.log(`PASS ${label}`);
    } catch (error) {
      failures += 1;
      console.error(`FAIL ${label}`);
      console.error(error);
    } finally {
      await page.close();
    }
  }

  await browser.close();
  return failures > 0 ? 1 : 0;
}
