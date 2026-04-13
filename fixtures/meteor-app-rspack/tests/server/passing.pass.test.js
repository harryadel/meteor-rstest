import { expect, test } from '@rstest/core';

import { greeting } from '../../server/testSubject.js';

test('server fixture can import application code', () => {
  expect(greeting()).toBe('server-ok');
});
