import { Meteor } from 'meteor/meteor';

Meteor.startup(() => {
  document.body.dataset.packageHost = 'ready';
});
