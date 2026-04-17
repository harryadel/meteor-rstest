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

Fixtures live under `fixtures/` and are wired through `METEOR_PACKAGE_DIRS` so the bundled local Atmosphere driver package can be exercised without publishing.

## App-facing helpers

`meteor-rstest` now ships the browser bridge pieces that an app needs for full-app publication tests:

- `meteor-rstest full-app` boots Meteor in real `meteor test --full-app` mode and runs files in `tests/full-app/**/*.pass.test.js`
- Your app should declare `meteor.testModule` in `package.json`, and those entrypoints should import the real app entrypoints plus any test-only bootstrap code they need
- `meteor-rstest/full-app/page` exposes page helpers like `bootHarness`, `login`, `subscribe`, `find`, `waitForCount`, and `call`
- `meteor-rstest/meteor/client-harness` installs the client-side bridge that those helpers talk to

For example, a client test entry can import `client/main.jsx` and then install any extra testing setup, while the server test entry can import `server/main.js` and then register seed/reset methods used by the suite.
