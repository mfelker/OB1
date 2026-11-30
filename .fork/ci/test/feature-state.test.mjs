import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs, { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clearActive, consumeGrant, createGrant, findSnapshot, holder, pruneSnapshots, readReservation, setActive, validGrant, writeReservation, writeSnapshot } from '../lib/feature-state.mjs';

/** A checkout-like directory whose .specify/feature.json holds `json` (raw text), or none. */
function checkout(json) {
  const root = mkdtempSync(join(tmpdir(), 'fork-state-'));
  if (json !== undefined) {
    mkdirSync(join(root, '.specify'));
    writeFileSync(join(root, '.specify', 'feature.json'), json);
  }
  return root;
}

const active = dir => JSON.stringify({ feature_directory: dir });

/** A commit grant lives 60 s (data-model.md Commit grant: `expires` is +60 s). */
const GRANT_TTL_MS = 60_000;

test('U52 the holder is SPECIFY_FEATURE_DIRECTORY when set, even if feature.json names another feature', () => {
  const root = checkout(active('specs/009-a'));
  assert.equal(holder(root, { SPECIFY_FEATURE_DIRECTORY: 'specs/011-b' }), 'specs/011-b');
});

test('U53 the holder is feature.json feature_directory when the variable is unset', () => {
  assert.equal(holder(checkout(active('specs/009-a')), {}), 'specs/009-a');
});

test('U54 there is no holder when neither the variable nor feature.json is present', () => {
  assert.equal(holder(checkout(), {}), null);
});

test('U55 an unreadable or invalid feature.json is an error, never "not held"', () => {
  // An empty feature_directory names no feature, so it too is invalid (re-audit T139 Finding 4).
  for (const bad of ['{not json', '{}', JSON.stringify({ feature_directory: 7 }), JSON.stringify({ feature_directory: '' })]) {
    assert.throws(() => holder(checkout(bad), {}), /\.specify\/feature\.json is not valid/, bad);
  }
});

test('U56 writing then removing the active feature leaves the checkout unheld', () => {
  const root = checkout();
  setActive(root, 'specs/011-b');
  assert.equal(holder(root, {}), 'specs/011-b');
  clearActive(root);
  assert.equal(holder(root, {}), null);
});

const STAGED = {
  number: '011', name: 'foo-bar', lane: 'staged', pr: 600,
  specBranch: 'fork/spec-011-stage-pr-600-foo-bar', codeBranch: 'stage/pr-600-foo-bar', reserved: '2026-12-01',
};

test('U57 a reservation record written then read returns the same fields', () => {
  const dir = join(checkout(), 'specs', '011-stage-pr-600-foo-bar');
  writeReservation(dir, STAGED);
  assert.deepEqual(readReservation(dir), STAGED);
});

test('U58 a reservation record whose pr does not match its lane is rejected on read', () => {
  const dir = join(checkout(), 'specs', '011-foo-bar');
  writeReservation(dir, { ...STAGED, lane: 'fork' });
  assert.throws(() => readReservation(dir), /reservation\.json is not valid: --pr is only for the staged lane/);
});

const T0 = Date.parse('2026-12-01T12:00:00Z');
const GRANT = { checkout: '/repo', paths: ['specs/011-foo-bar/reservation.json'], tool: 'new', now: T0 };

test('U59 a grant for this checkout, before its expiry, is valid', () => {
  const state = checkout();
  const nonce = createGrant(state, GRANT);
  assert.deepEqual(validGrant(state, nonce, { checkout: '/repo', now: T0 + 1000 })?.paths, GRANT.paths);
});

test('U60 a grant past its expiry is invalid', () => {
  const state = checkout();
  const nonce = createGrant(state, GRANT);
  assert.equal(validGrant(state, nonce, { checkout: '/repo', now: T0 + GRANT_TTL_MS + 1 }), null);
});

test('U61 a grant is valid up to and including its expiry instant, exactly 60 s after it was issued', () => {
  const state = checkout();
  const nonce = createGrant(state, GRANT);
  // Boundaries (re-audit T094 Finding 12): 1 ms before and exactly at T0 + 60 s are valid; U60 pins 1 ms after.
  assert.notEqual(validGrant(state, nonce, { checkout: '/repo', now: T0 + GRANT_TTL_MS - 1 }), null, '1 ms before expiry');
  assert.notEqual(validGrant(state, nonce, { checkout: '/repo', now: T0 + GRANT_TTL_MS }), null, 'at the expiry instant');
});

test('U62 a grant for another checkout is invalid', () => {
  const state = checkout();
  const nonce = createGrant(state, GRANT);
  assert.equal(validGrant(state, nonce, { checkout: '/other', now: T0 }), null);
});

test('U63 a used grant is gone afterwards (single-use)', () => {
  const state = checkout();
  const nonce = createGrant(state, GRANT);
  consumeGrant(state, nonce);
  assert.equal(validGrant(state, nonce, { checkout: '/repo', now: T0 }), null);
});

const SNAP = { sessionId: 's1', checkout: '/repo', holder: 'specs/011-b', featureJson: active('specs/011-b'), now: T0 };

test('U64 a snapshot is found by session_id and tool_use_id', () => {
  const state = checkout();
  writeSnapshot(state, { ...SNAP, toolUseId: 'tu-1' });
  writeSnapshot(state, { ...SNAP, toolUseId: 'tu-2', holder: 'specs/012-c', now: T0 + 1 });
  assert.equal(findSnapshot(state, { sessionId: 's1', toolUseId: 'tu-1' })?.holder, 'specs/011-b');
});

test('U65 with no matching tool_use_id, the newest snapshot of the same session is used', () => {
  const state = checkout();
  // The newest is neither first nor last by name, nor by write order (re-audit Finding 10).
  writeSnapshot(state, { ...SNAP, toolUseId: 'tu-z', holder: 'specs/009-a', now: T0 });
  writeSnapshot(state, { ...SNAP, toolUseId: 'tu-m', holder: 'specs/011-b', now: T0 + 5000 });
  writeSnapshot(state, { ...SNAP, toolUseId: 'tu-a', holder: 'specs/012-c', now: T0 + 1000 });
  assert.equal(findSnapshot(state, { sessionId: 's1', toolUseId: 'tu-unknown' })?.holder, 'specs/011-b');
});

test('U66 no snapshot is found for an unknown session', () => {
  const state = checkout();
  writeSnapshot(state, { ...SNAP, toolUseId: 'tu-1' });
  assert.equal(findSnapshot(state, { sessionId: 'other', toolUseId: 'tu-1' }), null);
});

const DAY = 24 * 60 * 60_000;

test('U67 pruning removes snapshots older than 24 hours', () => {
  const state = checkout();
  writeSnapshot(state, { ...SNAP, toolUseId: 'old', now: T0 - DAY - 1 });
  pruneSnapshots(state, T0);
  assert.equal(findSnapshot(state, { sessionId: 's1', toolUseId: 'old' }), null);
});

test('U68 pruning keeps a snapshot exactly 24 hours old (the boundary is not stale)', () => {
  const state = checkout();
  writeSnapshot(state, { ...SNAP, toolUseId: 'young', now: T0 - DAY });
  pruneSnapshots(state, T0);
  assert.equal(findSnapshot(state, { sessionId: 's1', toolUseId: 'young' })?.holder, 'specs/011-b');
});

test('U229 pruning skips a snapshot it cannot parse and still removes the old ones', () => {
  // Re-audit T107 Finding 6: a snapshot another session is still writing, or one cut short, must not stop the prune.
  const state = checkout();
  writeSnapshot(state, { ...SNAP, toolUseId: 'old', now: T0 - DAY - 1 });
  writeFileSync(join(state, 'snapshots', 's1', 'partial.json'), '{"checkout": "/re');
  assert.doesNotThrow(() => pruneSnapshots(state, T0), 'an unparsable snapshot does not stop the prune');
  assert.ok(!existsSync(join(state, 'snapshots', 's1', 'old.json')), 'the old snapshot is removed');
  assert.ok(existsSync(join(state, 'snapshots', 's1', 'partial.json')), 'the unparsable one is left for its writer');
});

// Re-audit T125 Finding 11: U231 meets this race only by timing. Here the read itself removes the file
// right after reading it, as a parallel session's prune would, so the race happens on every run.
test('U246 pruning tolerates an old snapshot that another session removes between its read and its delete', () => {
  const state = checkout();
  writeSnapshot(state, { ...SNAP, toolUseId: 'old', now: T0 - DAY - 1 });
  writeSnapshot(state, { ...SNAP, toolUseId: 'older', now: T0 - DAY - 2 });
  const old = join(state, 'snapshots', 's1', 'old.json');
  const older = join(state, 'snapshots', 's1', 'older.json');
  const read = fs.readFileSync;
  let raced = 0;
  try {
    fs.readFileSync = (path, ...rest) => {
      const text = read(path, ...rest);
      if (path === old) {
        raced += 1;
        rmSync(old);
      }
      return text;
    };
    syncBuiltinESMExports();
    assert.doesNotThrow(() => pruneSnapshots(state, T0), 'a snapshot gone before its delete does not stop the prune');
  } finally {
    fs.readFileSync = read;
    syncBuiltinESMExports();
  }
  // Re-audit T139 Finding 2: the race ran (once), and the prune went on to the other old snapshot.
  assert.equal(raced, 1, 'the parallel removal happened between the read and the delete');
  assert.ok(!existsSync(older), 'the prune continued past the raced snapshot');
});

test('U230 pruning never removes a session folder, so a writer in that session never finds it gone', () => {
  const state = checkout();
  writeSnapshot(state, { ...SNAP, toolUseId: 'old', now: T0 - DAY - 1 });
  pruneSnapshots(state, T0);
  assert.ok(existsSync(join(state, 'snapshots', 's1')), 'the emptied session folder is kept');
});
