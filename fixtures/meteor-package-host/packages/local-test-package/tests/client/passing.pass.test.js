import { expect, test } from '@rstest/core';

import { packageClientValue } from '../../client.js';

test('package client code loads', () => {
  expect(packageClientValue()).toBe('package-client-ok');
});
