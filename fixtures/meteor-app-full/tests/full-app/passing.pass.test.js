import { bootHarness, currentUser } from 'meteor-rstest/full-app/page';

export default async function runFullAppPassingTest({ page, rootUrl }) {
  await bootHarness(page, rootUrl, {
    readySelector: '[data-testid="app-title"]',
  });

  const title = await page.textContent('[data-testid="app-title"]');
  if (title !== 'meteor-rstest full app') {
    throw new Error(`Expected app title to be meteor-rstest full app, received ${title}`);
  }

  const user = await currentUser(page);
  if (user?.userId !== null) {
    throw new Error('Expected the harness to start without a logged-in user.');
  }
}
