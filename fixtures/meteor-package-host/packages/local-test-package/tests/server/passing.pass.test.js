import { expect, test } from '@rstest/core';

import { packageServerValue } from '../../server.js';

test('package server code loads', () => {
  expect(packageServerValue()).toBe('package-server-ok');
});
