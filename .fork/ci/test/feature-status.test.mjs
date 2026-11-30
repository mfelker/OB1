import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proposeStatus, specBranchState, statusProblem } from '../lib/feature-status.mjs';

const spec = status => `# Feature\n\n**Feature Branch**: \`fork/spec-012-foo\`\n\n**Status**: ${status}\n`;

test('U133 a spec whose single Status line holds a valid value passes the format check', () => {
  assert.equal(statusProblem({ specText: spec('Draft'), hasSpecBranch: false, merged: false }), null);
});

test('U134 a spec with no Status line fails, naming the rule', () => {
  assert.equal(statusProblem({ specText: '# Feature\n', hasSpecBranch: false, merged: false }), 'no **Status** line');
});

test('U135 a spec with two Status lines fails', () => {
  assert.equal(statusProblem({ specText: spec('Draft') + '\n**Status**: Draft\n', hasSpecBranch: false, merged: false }), 'more than one **Status** line');
});

test('U201 a spec whose single Status line is not one of the four values fails the format check, quoting the value', () => {
  assert.equal(statusProblem({ specText: spec('Implemented'), hasSpecBranch: false, merged: false }),
    'Status "Implemented" is not one of Draft, Spec landed — awaiting fork PR, Landed <date> via …, Abandoned <date>');
});

test('U136 Draft with its spec branch merged fails', () => {
  assert.equal(statusProblem({ specText: spec('Draft'), hasSpecBranch: true, merged: true }), 'Status is Draft but the spec branch is merged into main');
});

test('U137 Draft with its spec branch unmerged passes', () => {
  assert.equal(statusProblem({ specText: spec('Draft'), hasSpecBranch: true, merged: false }), null);
});

test('U138 Spec landed — awaiting fork PR with the spec branch unmerged fails', () => {
  assert.equal(statusProblem({ specText: spec('Spec landed — awaiting fork PR'), hasSpecBranch: true, merged: false }),
    'Status says the spec landed but the spec branch is not merged into main');
});

test('U139 Spec landed — awaiting fork PR with the spec branch merged passes', () => {
  assert.equal(statusProblem({ specText: spec('Spec landed — awaiting fork PR'), hasSpecBranch: true, merged: true }), null);
});

test('U140 Landed with the spec branch unmerged fails', () => {
  assert.equal(statusProblem({ specText: spec('Landed 2027-01-05 via abc1234'), hasSpecBranch: true, merged: false }),
    'Status says Landed but the spec branch is not merged into main');
});

test('U141 Landed with the spec branch merged passes', () => {
  assert.equal(statusProblem({ specText: spec('Landed 2027-01-05 via fork PR #41'), hasSpecBranch: true, merged: true }), null);
});

test('U142 Abandoned passes whether the spec branch is merged or not', () => {
  for (const merged of [true, false]) assert.equal(statusProblem({ specText: spec('Abandoned 2027-01-10'), hasSpecBranch: true, merged }), null, String(merged));
});

test('U143 a spec without a spec branch gets the format check only: Landed unmerged passes', () => {
  assert.equal(statusProblem({ specText: spec('Landed 2026-11-24 via fork PR #9'), hasSpecBranch: false, merged: false }), null);
});

test('U144 a spec with a reservation record counts as having a spec branch', () => {
  assert.equal(specBranchState({ id: '012-foo', hasReservation: true, subjects: [] }).hasSpecBranch, true);
});

test('U145 both the landing subject and git default merge subject count as merged', () => {
  for (const subject of ['[fork] Merge fork/spec-012-foo (land spec 012)', "Merge branch 'fork/spec-012-foo'"]) {
    assert.deepEqual(specBranchState({ id: '012-foo', hasReservation: false, subjects: ['other', subject] }), { hasSpecBranch: true, merged: true }, subject);
  }
});

test('U146 a merge subject for fork/spec-012-foo-bar does not count as merging fork/spec-012-foo', () => {
  assert.equal(specBranchState({ id: '012-foo', hasReservation: true, subjects: ["Merge branch 'fork/spec-012-foo-bar'"] }).merged, false);
});

// Negative control (T138 sweep, mutant B8): the branch name must start at a word boundary, not inside a longer name.
test('U248 a merge subject for oldfork/spec-012-foo does not count as merging fork/spec-012-foo', () => {
  assert.equal(specBranchState({ id: '012-foo', hasReservation: true, subjects: ["Merge branch 'oldfork/spec-012-foo'"] }).merged, false);
});

const MERGES = [
  { sha: 'eeee222', date: '2026-11-27', subject: 'Merge pull request #23 from mfelker/contrib/mfelker/self-hosted-supabase' },
  { sha: 'aaaa111', date: '2026-11-26', subject: 'Merge pull request #21 from mfelker/contrib/mfelker/self-hosted-supabase' },
];

test('U147 backfill picks the earliest merge whose subject names the spec Feature Branch', () => {
  assert.equal(proposeStatus({ featureBranch: 'contrib/mfelker/self-hosted-supabase', merges: MERGES }).evidence.sha, 'aaaa111');
});

test('U148 backfill writes via fork PR #N from Merge pull request #N from …', () => {
  assert.equal(proposeStatus({ featureBranch: 'contrib/mfelker/self-hosted-supabase', merges: MERGES }).status, 'Landed 2026-11-26 via fork PR #21');
});

test('U149 backfill writes via <short SHA> for a merge without a PR number', () => {
  const merges = [{ sha: 'abc1234', date: '2026-11-25', subject: "Merge branch 'fork/principle-v-guard'" }];
  assert.equal(proposeStatus({ featureBranch: 'fork/principle-v-guard', merges }).status, 'Landed 2026-11-25 via abc1234');
});

test('U150 backfill proposes Draft when no merge names the Feature Branch', () => {
  assert.deepEqual(proposeStatus({ featureBranch: 'stage/pr-513-mcp-auth-401', merges: MERGES }), { status: 'Draft', evidence: null });
});

test('U151 backfill leaves a spec whose Status is already valid unchanged', () => {
  // Corrected (cycle-log "U151 corrected"): a valid Status that agrees with the merges, not a stale Draft (FR-032).
  assert.equal(proposeStatus({ featureBranch: 'contrib/mfelker/self-hosted-supabase', merges: MERGES, current: 'Landed 2026-11-26 via fork PR #21' }), null);
  assert.equal(proposeStatus({ featureBranch: 'stage/pr-513-mcp-auth-401', merges: MERGES, current: 'Draft' }), null);
});

test('U152 backfill matches the Feature Branch exactly: fork/fork-ci does not match fork/fork-ci-extra', () => {
  const merges = [{ sha: 'abc1234', date: '2026-11-24', subject: 'Merge pull request #8 from mfelker/fork/fork-ci-extra' }];
  assert.equal(proposeStatus({ featureBranch: 'fork/fork-ci', merges }).status, 'Draft');
});

test('U202 backfill proposes Landed for a spec reading Draft when a merge names its Feature Branch', () => {
  assert.equal(proposeStatus({ featureBranch: 'contrib/mfelker/self-hosted-supabase', merges: MERGES, current: 'Draft' }).status, 'Landed 2026-11-26 via fork PR #21');
});
