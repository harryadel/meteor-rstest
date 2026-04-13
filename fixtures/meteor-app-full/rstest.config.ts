import { defineMeteorRstestConfig } from 'meteor-rstest/config';

export default defineMeteorRstestConfig({
  projects: {
    server: false,
    client: false,
    fullApp: true,
  },
});

