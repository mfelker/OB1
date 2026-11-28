import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkName } from '../lib/feature-model.mjs';

test('U1 accepts the kebab-case name foo-bar', () => {
  assert.equal(checkName('foo-bar'), null);
});

test('U2 rejects a name that is not kebab-case (uppercase, underscore, edge or doubled hyphen, empty)', () => {
  for (const bad of ['Foo-bar', 'foo_bar', '-foo', 'foo-', 'foo--bar', '']) {
    assert.match(checkName(bad) ?? '', /kebab-case/, `"${bad}" must be rejected`);
  }
});

test('U3 accepts a 40-character name', () => {
  const name = 'a'.repeat(40);
  assert.equal(checkName(name), null);
});
