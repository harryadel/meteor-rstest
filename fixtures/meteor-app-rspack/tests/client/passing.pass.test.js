import { expect, test } from '@rstest/core';

import { renderClientGreeting } from '../../client/testSubject.js';

test('client fixture can render DOM output', () => {
  expect(renderClientGreeting()).toBe('client-ok');
});
