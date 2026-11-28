import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ownerOnlyCommand } from '../lib/feature-shell.mjs';

test('U82 classifies node .fork/ci/bin/feature.mjs release as owner-only', () => {
  assert.equal(ownerOnlyCommand('node .fork/ci/bin/feature.mjs release'), 'release');
});
