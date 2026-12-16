import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { landedReason, todaysMessage } from './helpers/guard-text.mjs';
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

test('U73 held by X: a write under specs/X/ is allowed', () => {
  assert.deepEqual(decide({ relPath: 'specs/011-foo/plan.md', holder: 'specs/011-foo', folders: FOLDERS }), allowed);
});

test('U74 held by X: a write under an existing specs/Y/ is denied, naming Y', () => {
  const d = decide({ relPath: 'specs/009-f9/spec.md', holder: 'specs/011-foo', folders: FOLDERS });
  assert.equal(d.allowed, false);
  assert.match(d.reason, /specs\/009-f9 belongs to feature 009-f9; this session is held by 011-foo; work on 009-f9 from its own worktree/);
});

test('U75 held by X: a write under a new specs/Z/ is denied, with the bootstrap command', () => {
  const d = decide({ relPath: 'specs/012-new-thing/spec.md', holder: 'specs/011-foo', folders: FOLDERS });
  assert.equal(d.allowed, false);
  assert.match(d.reason, /starting a new feature in a checkout held by 011-foo; run feature\.mjs new <name> --lane fork\|upstream\|staged/);
});

test('U76 unheld: a write under any specs/Y/ is allowed', () => {
  assert.deepEqual(decide({ relPath: 'specs/009-f9/tasks.md', holder: null, folders: FOLDERS }), allowed);
});

test('U77 a path outside specs/ and .specify/feature.json is allowed by this guard', () => {
  // A nested specs/ path is not the top-level specs/ folder (re-audit T125 Finding 6).
  for (const relPath of ['.fork/ci/lib/x.mjs', 'docs/guide.md', '.specify/memory/constitution.md', 'docs/specs/009-x/a.md']) {
    assert.deepEqual(decide({ relPath, holder: 'specs/011-foo', folders: FOLDERS }), allowed, relPath);
  }
});

test('U78 a path outside any git checkout is allowed', () => {
  assert.deepEqual(decide({ relPath: null, holder: 'specs/011-foo', folders: FOLDERS }), allowed);
});

test('U80 no refusal reason tells the agent to run feature.mjs release', () => {
  const held = 'specs/011-foo';
  const denials = [
    decide({ relPath: ACTIVE, holder: held, newActive: 'specs/009-f9', folders: FOLDERS }),
    decide({ relPath: ACTIVE, holder: held, newActive: null, folders: FOLDERS }),
    decide({ relPath: 'specs/009-f9/spec.md', holder: held, folders: FOLDERS }),
    decide({ relPath: 'specs/009-f9/spec.md', holder: held, folders: FOLDERS, landed: new Set(['009-f9']) }),
    decide({ relPath: 'specs/012-new/spec.md', holder: held, folders: FOLDERS }),
  ];
  for (const d of denials) {
    assert.equal(d.allowed, false);
    assert.doesNotMatch(d.reason, /feature\.mjs release|\brun release\b/);
  }
});

test('U81 the decision does not change with the holder Status line (Draft or Landed: same decision)', () => {
  const write = { relPath: 'specs/012-new/spec.md', holder: 'specs/009-f9', folders: FOLDERS };
  const plain = decide(write);
  for (const holderStatus of ['Draft', 'Landed 2026-11-24 via fork PR #9']) {
    assert.deepEqual(decide({ ...write, holderStatus }), plain, holderStatus);
  }
  assert.equal(plain.allowed, false);
});

test('U214 a feature folder whose name is a prefix of the holder\'s (or the other way round) is another feature\'s folder', () => {
  const folders = new Set(['011-foo', '011-foo-bar']);
  for (const [holder, other] of [['specs/011-foo-bar', '011-foo'], ['specs/011-foo', '011-foo-bar']]) {
    const d = decide({ relPath: `specs/${other}/spec.md`, holder, folders });
    assert.equal(d.allowed, false, `${holder} writing specs/${other}`);
    assert.match(d.reason, new RegExp(`^specs/${other} belongs to feature ${other}; `), holder);
  }
});

// ---- Spec 016: the wording for a landed spec (contracts/guard-landed.md) ----

test('S016-U2 a spec outside the landed set, or with no set given, keeps its message and is not marked landed', () => {
  const write = { relPath: 'specs/009-f9/spec.md', holder: 'specs/011-foo', folders: FOLDERS };
  const expected = { allowed: false, reason: todaysMessage('009-f9', '011-foo') };
  assert.deepEqual(decide(write), expected, 'no set');
  assert.deepEqual(decide({ ...write, landed: new Set(['010-other']) }), expected, 'another spec landed');
});

test('S016-U3 a holder that has itself landed may still write under its own folder', () => {
  assert.deepEqual(decide({ relPath: 'specs/011-foo/tasks.md', holder: 'specs/011-foo', folders: FOLDERS, landed: new Set(['011-foo']) }), allowed);
});

test('S016-U4 unheld: a write under a landed spec folder is allowed', () => {
  assert.deepEqual(decide({ relPath: 'specs/009-f9/tasks.md', holder: null, folders: FOLDERS, landed: new Set(['009-f9']) }), allowed);
});

test('S016-U1 a write to a spec in the landed set is refused with the two routes, marked as landed', () => {
  const d = decide({ relPath: 'specs/009-f9/spec.md', holder: 'specs/011-foo', folders: FOLDERS, landed: new Set(['009-f9']) });
  assert.deepEqual(d, { allowed: false, landed: true, reason: landedReason('009-f9', '011-foo') });
});
