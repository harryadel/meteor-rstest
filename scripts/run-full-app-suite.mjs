import fs from 'node:fs';
import path from 'node:path';

import { chromium } from 'playwright';

async function waitForApp(rootUrl, timeoutMs = 45000) {
  const started = Date.now();

  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(rootUrl);
      if (response.ok) {
        return;
      }
    } catch (_error) {
      // retry until ready
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error(`Timed out waiting for ${rootUrl}`);
}

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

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

function resolveTestFiles(cwd, includePatterns) {
  const baseDir = path.join(cwd, 'tests', 'full-app');
  const allFiles = walk(baseDir).filter((file) => file.endsWith('.js'));

  if (includePatterns.length === 0) {
    return allFiles.filter((file) => file.endsWith('.pass.test.js'));
  }

  return allFiles.filter((file) => {
    const relative = path.relative(cwd, file).replaceAll(path.sep, '/');
    return includePatterns.some((pattern) => {
      if (pattern.endsWith('.fail.test.js')) {
        return relative.endsWith('.fail.test.js');
      }

      if (pattern.endsWith('.pass.test.js')) {
        return relative.endsWith('.pass.test.js');
      }

      return relative === pattern;
    });
  });
}

const cwd = process.cwd();
const rootUrl = process.env.ROOT_URL || 'http://127.0.0.1:3200/';
const includePatterns = (process.env.RSTEST_INCLUDE || '')
  .split(',')
  .map((entry) => entry.trim())
  .filter(Boolean);

const testFiles = resolveTestFiles(cwd, includePatterns);

if (testFiles.length === 0) {
  console.log('No full-app tests matched.');
  process.exit(0);
}

let failures = 0;
await waitForApp(rootUrl);
const browser = await chromium.launch();

for (const file of testFiles) {
  const page = await browser.newPage();
  const module = await import(`file://${file}`);

  console.log(`Running full-app test: ${path.relative(cwd, file)}`);

  try {
    await module.default({
      browser,
      page,
      rootUrl,
    });
    console.log(`PASS ${path.relative(cwd, file)}`);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${path.relative(cwd, file)}`);
    console.error(error);
  } finally {
    await page.close();
  }
}

await browser.close();
process.exit(failures > 0 ? 1 : 0);
