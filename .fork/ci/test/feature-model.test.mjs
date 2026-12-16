import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLane, checkName, codeBranch, codeWorktree, featureId, formatStatus, nextNumber, parseStatus, specBranch, specWorktree, statusOf } from '../lib/feature-model.mjs';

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

test('U4 rejects a 41-character name', () => {
  assert.match(checkName('a'.repeat(41)) ?? '', /40 characters/);
});

test('U5 derives id 011-foo-bar for the fork and upstream lanes', () => {
  for (const lane of ['fork', 'upstream']) {
    assert.equal(featureId({ number: '011', name: 'foo-bar', lane }), '011-foo-bar');
  }
});

test('U6 derives id 011-stage-pr-600-foo-bar for the staged lane', () => {
  assert.equal(featureId({ number: '011', name: 'foo-bar', lane: 'staged', pr: 600 }), '011-stage-pr-600-foo-bar');
});

test('U7 derives spec branch fork/spec-<id>', () => {
  assert.equal(specBranch({ number: '011', name: 'foo-bar', lane: 'upstream' }), 'fork/spec-011-foo-bar');
  assert.equal(specBranch({ number: '011', name: 'foo-bar', lane: 'staged', pr: 600 }), 'fork/spec-011-stage-pr-600-foo-bar');
});

test('U8 derives code branch = spec branch for the fork lane', () => {
  assert.equal(codeBranch({ number: '011', name: 'foo-bar', lane: 'fork' }), 'fork/spec-011-foo-bar');
});

test('U9 derives code branch contrib/mfelker/<name> for the upstream lane', () => {
  assert.equal(codeBranch({ number: '011', name: 'foo-bar', lane: 'upstream' }), 'contrib/mfelker/foo-bar');
});

test('U10 derives code branch stage/pr-<N>-<name> for the staged lane', () => {
  assert.equal(codeBranch({ number: '011', name: 'foo-bar', lane: 'staged', pr: 600 }), 'stage/pr-600-foo-bar');
});

const REPO = '/home/owner/ob1';

test('U11 derives spec worktree <repo>/.worktrees/spec-<id>', () => {
  assert.equal(specWorktree(REPO, { number: '011', name: 'foo-bar', lane: 'fork' }), '/home/owner/ob1/.worktrees/spec-011-foo-bar');
});

test('U12 derives code worktree <repo>/.worktrees/contrib-<name> for the upstream lane', () => {
  assert.equal(codeWorktree(REPO, { number: '011', name: 'foo-bar', lane: 'upstream' }), '/home/owner/ob1/.worktrees/contrib-foo-bar');
});

test('U13 derives code worktree <repo>/.worktrees/stage-pr-<N>-<name> for the staged lane', () => {
  assert.equal(codeWorktree(REPO, { number: '011', name: 'foo-bar', lane: 'staged', pr: 600 }), '/home/owner/ob1/.worktrees/stage-pr-600-foo-bar');
});

test('U14 derives no code worktree for the fork lane', () => {
  assert.equal(codeWorktree(REPO, { number: '011', name: 'foo-bar', lane: 'fork' }), null);
});

test('U15 next number is the highest NNN + 1, zero-padded to 3 digits', () => {
  assert.equal(nextNumber(['001-a', '010-b', '009-c']), '011');
  assert.equal(nextNumber(['099-z']), '100');
});

test('U16 next number is 001 when there are no spec folders', () => {
  assert.equal(nextNumber([]), '001');
});

test('U17 next-number scan ignores entries without a 3-digit prefix', () => {
  assert.equal(nextNumber(['README.md', '004-d', 'notes', '12-short']), '005');
});

test('U18 rejects an unknown lane', () => {
  assert.match(checkLane('feature', undefined) ?? '', /lane "feature" is not one of fork, upstream, staged/);
});

test('U19 rejects the staged lane without a PR number', () => {
  assert.match(checkLane('staged', undefined) ?? '', /staged lane needs --pr/);
});

test('U20 rejects a PR number for the fork or upstream lane', () => {
  for (const lane of ['fork', 'upstream']) {
    assert.match(checkLane(lane, 5) ?? '', /--pr is only for the staged lane/, lane);
  }
});

test('U21 rejects a PR number that is not a positive integer', () => {
  for (const pr of ['0', '-1', 'abc', '1.5']) {
    assert.match(checkLane('staged', pr) ?? '', /PR number .* is not a positive integer/, pr);
  }
});

test('U22 parses Status Draft', () => {
  assert.deepEqual(parseStatus('Draft'), { kind: 'draft' });
});

test('U23 parses Status Spec landed — awaiting fork PR', () => {
  assert.deepEqual(parseStatus('Spec landed — awaiting fork PR'), { kind: 'spec-landed' });
});

test('U24 parses Status Landed <date> via <sha>', () => {
  assert.deepEqual(parseStatus('Landed 2026-11-24 via abc1234'), { kind: 'landed', date: '2026-11-24', sha: 'abc1234' });
});

test('U25 parses Status Landed <date> via fork PR #N', () => {
  assert.deepEqual(parseStatus('Landed 2026-11-24 via fork PR #9'), { kind: 'landed', date: '2026-11-24', pr: 9 });
});

test('U26 parses Status Abandoned <date>', () => {
  assert.deepEqual(parseStatus('Abandoned 2027-01-10'), { kind: 'abandoned', date: '2027-01-10' });
});

test('U27 rejects the legacy Status values Implemented and Complete (…)', () => {
  assert.equal(parseStatus('Implemented'), null);
  assert.equal(parseStatus('Complete (landed on the fork via #33, `4f74232`, 2026-11-27)'), null);
});

test('U28 rejects a valid Status value followed by trailing text', () => {
  assert.equal(parseStatus('Draft (note)'), null);
  assert.equal(parseStatus('Landed 2026-11-24 via fork PR #9 (follow-up #23)'), null);
});

test('U29 rejects Spec landed written with a hyphen instead of the em dash', () => {
  assert.equal(parseStatus('Spec landed - awaiting fork PR'), null);
});

test('U30 accepts a 7-hex-digit SHA in Landed … via', () => {
  assert.equal(parseStatus('Landed 2026-11-24 via abcdef1')?.sha, 'abcdef1');
});

test('U31 rejects a 6-hex-digit SHA', () => {
  assert.equal(parseStatus('Landed 2026-11-24 via abcdef'), null);
});

test('U32 accepts a 40-hex-digit SHA', () => {
  const full = 'a'.repeat(40);
  assert.equal(parseStatus(`Landed 2026-11-24 via ${full}`)?.sha, full);
});

test('U33 rejects a 41-hex-digit SHA', () => {
  assert.equal(parseStatus(`Landed 2026-11-24 via ${'a'.repeat(41)}`), null);
});

test('U34 rejects an invalid date in a Status value', () => {
  assert.equal(parseStatus('Landed 2026-13-01 via fork PR #9'), null);
  assert.equal(parseStatus('Landed 2026-13-01 via abc1234'), null, 'the SHA form checks its date too (re-audit T125 Finding 7)');
  assert.equal(parseStatus('Abandoned 2026-02-30'), null);
  assert.equal(parseStatus('Landed 26-11-24 via abc1234'), null);
});

// Re-audit T125 Finding 7 (FM8): a fork PR number is a positive integer, as in contracts/status.md.
test('U243 rejects fork PR #0 and a PR number with a leading zero', () => {
  assert.equal(parseStatus('Landed 2026-11-24 via fork PR #0'), null, '#0');
  assert.equal(parseStatus('Landed 2026-11-24 via fork PR #09'), null, '#09');
});

test('U35 formatting then parsing returns the same value for each of the four kinds', () => {
  const samples = [
    { kind: 'draft' },
    { kind: 'spec-landed' },
    { kind: 'landed', date: '2026-11-24', sha: 'abc1234' },
    { kind: 'landed', date: '2026-11-24', pr: 9 },
    { kind: 'abandoned', date: '2027-01-10' },
  ];
  for (const status of samples) assert.deepEqual(parseStatus(formatStatus(status)), status);
});

test('S016-U5 statusOf reads the Status line of a spec text, undefined when it has none', () => {
  assert.equal(statusOf('# foo\n\n**Status**: Landed 2026-11-24 via abc1234\n\n**Input**: x\n'), 'Landed 2026-11-24 via abc1234');
  assert.equal(statusOf('# foo\n\nStatus: Draft\n'), undefined);
  assert.equal(statusOf('# foo\n\nIt said **Status**: Draft once.\n\n**Status**: Landed 2026-11-24 via abc1234\n'), 'Landed 2026-11-24 via abc1234', 'a Status quoted mid-line');
});
