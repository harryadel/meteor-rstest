function truthy(value) {
  return value === '1' || value === 'true';
}

function splitPatterns(value) {
  if (!value) {
    return [];
  }

  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export default function setArgs() {
  const {
    METEOR_AUTO_RESTART,
    MOCHA_GREP,
    RSTEST_BROWSER,
    RSTEST_CLIENT_BOOTSTRAP_MODULE,
    RSTEST_FULL_APP,
    RSTEST_INCLUDE,
    RSTEST_JSON_OUTPUT,
    RSTEST_JUNIT_OUTPUT,
    RSTEST_MODE,
    RSTEST_NAME_PATTERN,
    RSTEST_RUN_CLIENT,
    RSTEST_RUN_SERVER,
    TEST_WATCH,
  } = process.env;

  const namePattern = RSTEST_NAME_PATTERN || MOCHA_GREP;

  const runtimeArgs = {
    manifest: {
      mode: RSTEST_MODE || (truthy(RSTEST_FULL_APP) ? 'full-app' : 'server'),
      watch: truthy(TEST_WATCH) || METEOR_AUTO_RESTART === 'true',
      browser: RSTEST_BROWSER || 'chromium',
      reporters: process.env.GITHUB_ACTIONS === 'true'
        ? ['default', 'github-actions']
        : ['default'],
      filter: {
        include: splitPatterns(RSTEST_INCLUDE),
        namePattern,
      },
      artifactPaths: {
        junit: RSTEST_JUNIT_OUTPUT,
        json: RSTEST_JSON_OUTPUT,
      },
      bootstrap: {
        clientModule: RSTEST_CLIENT_BOOTSTRAP_MODULE || null,
      },
    },
    runnerOptions: {
      runClient: RSTEST_RUN_CLIENT !== '0' && RSTEST_RUN_CLIENT !== 'false',
      runServer: RSTEST_RUN_SERVER !== '0' && RSTEST_RUN_SERVER !== 'false',
      fullApp: truthy(RSTEST_FULL_APP),
    },
  };

  Meteor.settings.public = Meteor.settings.public || {};
  Meteor.settings.public.rstestRuntimeArgs = runtimeArgs;

  return runtimeArgs;
}
