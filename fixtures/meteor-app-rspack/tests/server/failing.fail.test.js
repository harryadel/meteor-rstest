import { expect, test } from '@rstest/core';

test('server fixture failing case', () => {
  expect('server-ok').toBe('nope');
});

