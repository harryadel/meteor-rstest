import { expect, test } from '@rstest/core';

test('package client failing case', () => {
  expect(document.body.dataset.packageHost).toBe('not-ready');
});

