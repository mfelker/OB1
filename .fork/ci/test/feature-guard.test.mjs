import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide } from '../lib/feature-guard.mjs';

const FOLDERS = new Set(['009-f9', '011-foo']);
const ACTIVE = '.specify/feature.json';
const allowed = { allowed: true };

test('U69 unheld: a write of .specify/feature.json with any value is allowed', () => {
  assert.deepEqual(decide({ relPath: ACTIVE, holder: null, newActive: 'specs/011-foo', folders: FOLDERS }), allowed);
});

test('U70 held by X: a write of feature.json naming X is allowed', () => {
  assert.deepEqual(decide({ relPath: ACTIVE, holder: 'specs/011-foo', newActive: 'specs/011-foo', folders: FOLDERS }), allowed);
});
