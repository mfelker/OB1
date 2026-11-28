import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ownerOnlyCommand } from '../lib/feature-shell.mjs';

test('U82 classifies node .fork/ci/bin/feature.mjs release as owner-only', () => {
  assert.equal(ownerOnlyCommand('node .fork/ci/bin/feature.mjs release'), 'release');
});

test('U83 classifies an absolute-path feature.mjs release with node flags as owner-only', () => {
  assert.equal(ownerOnlyCommand("node --no-warnings '/Users/me/ob1/.worktrees/spec-010/.fork/ci/bin/feature.mjs'  release --checkout ."), 'release');
});

test('U84 classifies feature.mjs land <id> as owner-only', () => {
  assert.equal(ownerOnlyCommand('node .fork/ci/bin/feature.mjs land 010-parallel-sessions'), 'land');
});

test('U85 classifies feature.mjs abandon <id> as owner-only', () => {
  assert.equal(ownerOnlyCommand('node .fork/ci/bin/feature.mjs abandon 012-demo'), 'abandon');
});

test('U86 classifies feature.mjs backfill-status without --dry-run as owner-only', () => {
  assert.equal(ownerOnlyCommand('node .fork/ci/bin/feature.mjs backfill-status --repo /Users/me/ob1'), 'backfill-status');
});

test('U87 does not classify feature.mjs backfill-status --dry-run as owner-only', () => {
  assert.equal(ownerOnlyCommand('node .fork/ci/bin/feature.mjs backfill-status --dry-run --repo /Users/me/ob1'), null);
});
