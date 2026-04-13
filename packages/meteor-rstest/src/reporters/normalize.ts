export type MeteorReporter = 'default' | 'dot' | 'verbose' | 'github-actions' | 'junit' | 'json';

export function normalizeReporters(
  reporters: MeteorReporter[] | undefined,
  artifactPaths?: { junit?: string; json?: string },
): Array<string | [string, Record<string, string>]> {
  const base = reporters && reporters.length > 0
    ? [...reporters]
    : process.env.GITHUB_ACTIONS === 'true'
      ? ['default', 'github-actions']
      : ['default'];

  const normalized: Array<string | [string, Record<string, string>]> = [];
  const seen = new Set<string>();

  for (const reporter of base) {
    if (seen.has(reporter)) {
      continue;
    }

    seen.add(reporter);

    if (reporter === 'junit' && artifactPaths?.junit) {
      normalized.push(['junit', { outputPath: artifactPaths.junit }]);
      continue;
    }

    if (reporter === 'json' && artifactPaths?.json) {
      normalized.push(['json', { outputPath: artifactPaths.json }]);
      continue;
    }

    normalized.push(reporter);
  }

  if (artifactPaths?.junit && !seen.has('junit')) {
    normalized.push(['junit', { outputPath: artifactPaths.junit }]);
  }

  if (artifactPaths?.json && !seen.has('json')) {
    normalized.push(['json', { outputPath: artifactPaths.json }]);
  }

  return normalized;
}

