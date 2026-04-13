Package.describe({
  name: 'local-test-package',
  version: '0.1.0',
  summary: 'Fixture package for communitypackages:rstest',
});

Package.onUse(function onUse(api) {
  api.use('ecmascript');
  api.mainModule('server.js', 'server');
  api.mainModule('client.js', 'client');
});

Package.onTest(function onTest(api) {
  api.use('ecmascript');
  api.use('local-test-package');
  api.mainModule('tests/server.entry.js', 'server');
  api.mainModule('tests/client.entry.js', 'client');
});

