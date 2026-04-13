Package.describe({
  name: 'communitypackages:rstest',
  summary: 'Run Meteor tests through a Rstest-first driver package',
  git: 'https://github.com/communitypackages/meteor-rstest.git',
  documentation: '../../README.md',
  version: '0.1.0',
  testOnly: true,
});

Package.onUse(function onUse(api) {
  api.versionsFrom(['3.4']);
  api.use(['ecmascript', 'fetch']);
  api.mainModule('client.js', 'client');
  api.mainModule('server.js', 'server');
});

