import { Meteor } from 'meteor/meteor';

import { renderApp } from '../imports/ui/renderApp.js';

if (Meteor.isClient) {
  Meteor.startup(() => {
    renderApp();
  });
}
