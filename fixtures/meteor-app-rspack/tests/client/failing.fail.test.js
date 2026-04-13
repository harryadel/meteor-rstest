import { expect, test } from '@rstest/core';

test('client fixture failing case', () => {
  expect(document.body.dataset.missing).toBe('present');
});

