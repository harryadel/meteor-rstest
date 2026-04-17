import { Meteor } from 'meteor/meteor';

import { renderApp } from '../imports/ui/renderApp.js';

if (Meteor.isClient) {
  Meteor.startup(async () => {
    if (Meteor.settings?.public?.rstest) {
      const { installMeteorRstestClientHarness } = await import('meteor-rstest/meteor/client-harness');
      installMeteorRstestClientHarness({
        readyHtml: '<main data-testid="app-title">meteor-rstest full app</main>',
      });
      return;
    }

    renderApp();
  });
}
