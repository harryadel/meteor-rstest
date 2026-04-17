# meteor-rstest

An experimental monorepo for a new Meteor testing stack built around Rstest.

## Packages

- `communitypackages:rstest`: Meteor driver package used with `meteor test`, `meteor test --full-app`, and `meteor test-packages`
- `meteor-rstest`: npm package with Rstest config helpers, manifest utilities, and shared test runner helpers

## Local development

```bash
npm install
npm run build
npm run test:app
npm run test:full-app
npm run test:package
```

Fixtures live under `fixtures/` and are wired through `METEOR_PACKAGE_DIRS` so the local Atmosphere package can be exercised without publishing.

## App-facing helpers

`meteor-rstest` now ships the browser bridge pieces that an app needs for full-app publication tests:

- `meteor-rstest full-app` starts a Meteor app, waits for it to come up, and runs files in `tests/full-app/**/*.pass.test.js`
- `meteor-rstest/full-app/page` exposes page helpers like `bootHarness`, `login`, `subscribe`, `find`, `waitForCount`, and `call`
- `meteor-rstest/meteor/client-harness` installs the client-side bridge that those helpers talk to
