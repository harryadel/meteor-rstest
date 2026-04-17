import { bootHarness, call, currentUser } from 'meteor-rstest/full-app/page';

export default async function runFullAppPassingTest({ page, rootUrl }) {
  await bootHarness(page, rootUrl);

  const title = await page.textContent('[data-testid="app-title"]');
  if (title !== 'meteor-rstest full app') {
    throw new Error(`Expected app title to be meteor-rstest full app, received ${title}`);
  }

  const clientTestModuleLoaded = await page.evaluate(() => window.__fixtureClientTestModuleLoaded === true);
  if (!clientTestModuleLoaded) {
    throw new Error('Expected the fixture client testModule to run before the full-app test.');
  }

  const serverTestModuleLoaded = await call(page, 'fixture.testModule.loaded');
  if (serverTestModuleLoaded !== true) {
    throw new Error('Expected the fixture server testModule method to be available.');
  }

  const user = await currentUser(page);
  if (user?.userId !== null) {
    throw new Error('Expected the harness to start without a logged-in user.');
  }
}
