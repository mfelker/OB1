import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkName } from '../lib/feature-model.mjs';

test('U1 accepts the kebab-case name foo-bar', () => {
  assert.equal(checkName('foo-bar'), null);
});
