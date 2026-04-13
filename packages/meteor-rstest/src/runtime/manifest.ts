import { normalizeReporters, type MeteorReporter } from '../reporters/normalize.js';

export type RuntimeMode = 'server' | 'client' | 'full-app' | 'package';

export interface ArtifactPaths {
  junit?: string;
  json?: string;
}

export interface RuntimeManifest {
  mode: RuntimeMode;
  watch: boolean;
  browser: 'chromium';
  reporters: Array<string | [string, Record<string, string>]>;
  filter: {
    include: string[];
    namePattern?: string;
  };
  artifactPaths: ArtifactPaths;
}

export interface MeteorProjectOptions {
  server?: boolean;
  client?: boolean;
  fullApp?: boolean;
}

export interface MeteorRstestConfigOptions {
  projects?: MeteorProjectOptions;
  meteor?: {
    browser?: 'chromium';
    aggregateOutput?: boolean;
    watchMode?: 'meteor' | 'rstest';
    reporters?: MeteorReporter[];
  };
  include?: {
    server?: string[];
    client?: string[];
    fullApp?: string[];
  };
  artifactPaths?: ArtifactPaths;
}

export function createRuntimeManifest(input: {
  mode: RuntimeMode;
  watch?: boolean;
  browser?: 'chromium';
  reporters?: MeteorReporter[];
  include?: string[];
  namePattern?: string;
  artifactPaths?: ArtifactPaths;
}): RuntimeManifest {
  return {
    mode: input.mode,
    watch: Boolean(input.watch),
    browser: input.browser ?? 'chromium',
    reporters: normalizeReporters(input.reporters, input.artifactPaths),
    filter: {
      include: input.include ?? [],
      namePattern: input.namePattern,
    },
    artifactPaths: input.artifactPaths ?? {},
  };
}

