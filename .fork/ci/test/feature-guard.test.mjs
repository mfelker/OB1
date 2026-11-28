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

test('U71 held by X: a write of feature.json naming Y is denied, naming X and the release-then-set steps', () => {
  const d = decide({ relPath: ACTIVE, holder: 'specs/011-foo', newActive: 'specs/009-f9', folders: FOLDERS });
  assert.equal(d.allowed, false);
  assert.match(d.reason, /held by 011-foo/);
  assert.match(d.reason, /ask the owner to release 011-foo, then run feature\.mjs set 009-f9/);
});

test('U72 held by X: removing the feature_directory value is denied', () => {
  const d = decide({ relPath: ACTIVE, holder: 'specs/011-foo', newActive: null, folders: FOLDERS });
  assert.equal(d.allowed, false);
  assert.match(d.reason, /held by 011-foo; only the owner can release it/);
});
