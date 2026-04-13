import { defineMeteorRstestConfig } from 'meteor-rstest/config';

export default defineMeteorRstestConfig({
  projects: {
    server: true,
    client: true,
    fullApp: false,
  },
  include: {
    server: ['packages/local-test-package/tests/server/**/*.pass.test.[jt]s'],
    client: ['packages/local-test-package/tests/client/**/*.pass.test.[jt]s'],
  },
});
