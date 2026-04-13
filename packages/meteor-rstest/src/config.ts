import { defineConfig } from '@rstest/core';
import type { MeteorRstestConfigOptions } from './runtime/manifest.js';
import { normalizeReporters } from './reporters/normalize.js';

function defaultInclude() {
  return {
    server: ['tests/server/**/*.pass.test.[jt]s'],
    client: ['tests/client/**/*.pass.test.[jt]s'],
    fullApp: ['tests/full-app/**/*.pass.test.[jt]s'],
  };
}

export function defineMeteorRstestConfig(options: MeteorRstestConfigOptions = {}) {
  const include = {
    ...defaultInclude(),
    ...options.include,
  };

  const reporters = normalizeReporters(
    options.meteor?.reporters,
    options.artifactPaths,
  );

  const projects: any[] = [];

  if (options.projects?.server !== false) {
    projects.push({
      name: 'meteor-server',
      include: include.server,
    });
  }

  if (options.projects?.client !== false) {
    projects.push({
      name: 'meteor-client',
      include: include.client,
      browser: {
        enabled: true,
        provider: 'playwright',
        browser: options.meteor?.browser ?? 'chromium',
        headless: true,
      },
    });
  }

  if (options.projects?.fullApp !== false) {
    projects.push({
      name: 'meteor-full-app',
      include: include.fullApp,
    });
  }

  return defineConfig({
    reporters,
    projects,
  } as any);
}
