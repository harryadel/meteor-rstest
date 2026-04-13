import { Meteor } from 'meteor/meteor';

import { greeting } from './testSubject.js';

Meteor.startup(() => {
  console.log(`meteor-rstest fixture booted: ${greeting()}`);
});
