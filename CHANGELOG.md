# Changelog

All notable changes to `meteor-rstest` will be documented in this file.

The format is based on Keep a Changelog, and this project follows Semantic Versioning.

## [0.2.1] - 2026-04-17

### Added
- `meteor-rstest full-app --server-bootstrap` for loading server-only test bootstrap modules in real Meteor app-test mode.
- A temporary overlay-app generator for full-app runs so `meteor-rstest` can inject `meteor.testModule` entrypoints without requiring the tested app to hardcode them in `package.json`.
- A bundled full-app worker entrypoint that runs the Rstest browser suite after Meteor starts.
- A published changelog.

### Changed
- Switched `meteor-rstest full-app` from `meteor run` to real `meteor test --full-app --driver-package communitypackages:rstest`.
- Moved the bundled Atmosphere driver package into the npm package payload so local installs can boot the driver without extra repo setup.
- Full-app fixture coverage now boots through package-managed bootstrap modules instead of a fixture-local `meteor.testModule`.
- Full-app page runs now use the configured app wait timeout for Playwright navigation and selector waits.

### Fixed
- Fixed the startup deadlock where the full-app worker could wait on HTTP before the Meteor app had fully started.
- Fixed the client harness so it appends a ready marker instead of replacing the whole document body.
- Fixed package-managed full-app bootstrapping for real Meteor test mode by generating temporary client and server test entry modules.
- Fixed large-app full-app runs getting cut off by Playwright's default 30 second navigation timeout.
