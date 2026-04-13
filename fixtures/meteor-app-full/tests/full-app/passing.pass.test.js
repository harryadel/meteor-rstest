export default async function runFullAppPassingTest({ page, rootUrl }) {
  await page.goto(rootUrl, { waitUntil: 'domcontentloaded' });

  const title = await page.textContent('[data-testid="app-title"]');
  if (title !== 'meteor-rstest full app') {
    throw new Error(`Expected app title to be meteor-rstest full app, received ${title}`);
  }
}
