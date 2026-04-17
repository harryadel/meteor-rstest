import '../client/main.js';

import { Meteor } from 'meteor/meteor';
import { installMeteorRstestClientHarness } from 'meteor-rstest/meteor/client-harness';

installMeteorRstestClientHarness();

if (Meteor.isClient) {
  window.__fixtureClientTestModuleLoaded = true;
}
