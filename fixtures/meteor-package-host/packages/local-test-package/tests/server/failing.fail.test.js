import { expect, test } from '@rstest/core';

test('package server failing case', () => {
  expect('package-server-ok').toBe('wrong');
});

