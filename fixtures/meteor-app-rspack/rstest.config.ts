import { defineMeteorRstestConfig } from 'meteor-rstest/config';

export default defineMeteorRstestConfig({
  projects: {
    server: true,
    client: true,
    fullApp: false,
  },
  meteor: {
    browser: 'chromium',
  },
});

