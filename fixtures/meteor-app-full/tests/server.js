import '../server/main.js';

import { Meteor } from 'meteor/meteor';

Meteor.methods({
  'fixture.testModule.loaded'() {
    return true;
  },
});
