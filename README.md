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

