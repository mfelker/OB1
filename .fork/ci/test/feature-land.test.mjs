import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gateProblems, ledgerRow, ledgerTitle, mainBlockers, selectPhase, upsertLedger } from '../lib/feature-land.mjs';

const DRAFT = { kind: 'draft' };
const SPEC_LANDED = { kind: 'spec-landed' };

test('U115 fork lane, spec branch not merged: selects land (merge, Landed, release, cleanup)', () => {
  assert.equal(selectPhase({ lane: 'fork', status: DRAFT, specMerged: false }).action, 'land');
});

test('U116 PR lane, spec branch not merged: selects phase 1', () => {
  for (const lane of ['staged', 'upstream']) assert.equal(selectPhase({ lane, status: DRAFT, specMerged: false }).action, 'phase1', lane);
});

test('U117 PR lane, spec merged, main 1 commit ahead: stops with push main and the count', () => {
  const d = selectPhase({ lane: 'staged', status: SPEC_LANDED, specMerged: true, prMerged: false, ahead: 1 });
  assert.equal(d.action, 'stop');
  assert.match(d.message, /main is 1 commit ahead of origin\/main; push main before merging the fork PR/);
});

test('U118 PR lane, spec merged, main 0 ahead, fork PR not merged: stops with merge the fork PR', () => {
  const d = selectPhase({ lane: 'upstream', status: SPEC_LANDED, specMerged: true, prMerged: false, ahead: 0 });
  assert.equal(d.action, 'stop');
  assert.match(d.message, /merge the fork PR, then run land again/);
});

const FETCH_ERROR = "fatal: '/x/no-such-remote.git' does not appear to be a git repository";

test('U262 PR lane, spec merged, origin fetch failed: stops naming the fetch failure with git error, not the fork PR', () => {
  const d = selectPhase({ lane: 'staged', status: SPEC_LANDED, specMerged: true, fetchError: FETCH_ERROR });
  assert.equal(d.action, 'stop');
  assert.equal(d.message, `cannot fetch origin: ${FETCH_ERROR}; fix access to origin, then run land again`);
});

test('U263 PR lane, spec merged, origin fetch failed with no git output: stops without an empty error part', () => {
  const d = selectPhase({ lane: 'upstream', status: SPEC_LANDED, specMerged: true, fetchError: '' });
  assert.equal(d.action, 'stop');
  assert.equal(d.message, 'cannot fetch origin; fix access to origin, then run land again');
});

test('U264 PR lane, spec branch not merged, origin fetch failed: still selects phase 1, which needs no origin', () => {
  for (const lane of ['staged', 'upstream']) assert.equal(selectPhase({ lane, status: DRAFT, specMerged: false, fetchError: FETCH_ERROR }).action, 'phase1', lane);
});

test('U265 PR lane, origin fetch failed with several lines of git output: the stop is one line carrying the first', () => {
  const output = `\n${FETCH_ERROR}\nfatal: Could not read from remote repository.\n\nPlease make sure you have the correct access rights`;
  const d = selectPhase({ lane: 'staged', status: SPEC_LANDED, specMerged: true, fetchError: output });
  assert.equal(d.message, `cannot fetch origin: ${FETCH_ERROR}; fix access to origin, then run land again`);
});

test('U266 PR lane, origin fetch failed: blank, padded and CRLF lines of git output are trimmed out of the stop', () => {
  const output = `  \r\n  ${FETCH_ERROR}  \r\nfatal: Could not read from remote repository.\r\n`;
  const d = selectPhase({ lane: 'staged', status: SPEC_LANDED, specMerged: true, fetchError: output });
  assert.equal(d.message, `cannot fetch origin: ${FETCH_ERROR}; fix access to origin, then run land again`);
});

test('U119 PR lane, fork PR merged: selects phase 2', () => {
  assert.equal(selectPhase({ lane: 'staged', status: SPEC_LANDED, specMerged: true, prMerged: true, ahead: 0 }).action, 'phase2');
});

test('U120 Status already Landed: selects report only', () => {
  const landed = { kind: 'landed', date: '2027-01-05', pr: 41 };
  for (const lane of ['fork', 'staged']) assert.equal(selectPhase({ lane, status: landed, specMerged: true, prMerged: true, ahead: 0 }).action, 'report', lane);
});

const report = verdict => `---\nfeature: 011-x\nverdict: ${verdict}\n---\n\n# Verification\n`;
const DONE_TASKS = '## Phase 1\n\n- [X] T001 done\n';

test('U121 a missing tdd/verification.md fails the gate', () => {
  assert.deepEqual(gateProblems({ verification: null, tasks: DONE_TASKS }), ['tdd/verification.md is missing (run /speckit-tdd-verify)']);
});

test('U122 verdict FAIL fails the gate', () => {
  assert.deepEqual(gateProblems({ verification: report('FAIL'), tasks: DONE_TASKS }), ['tdd/verification.md verdict is FAIL (needs PASS or PASS_WITH_GAPS)']);
});

test('U123 verdict BLOCKED fails the gate', () => {
  assert.deepEqual(gateProblems({ verification: report('BLOCKED'), tasks: DONE_TASKS }), ['tdd/verification.md verdict is BLOCKED (needs PASS or PASS_WITH_GAPS)']);
});


test('U124 verdict PASS_WITH_GAPS passes the gate', () => {
  assert.deepEqual(gateProblems({ verification: report('PASS_WITH_GAPS'), tasks: DONE_TASKS }), []);
});

const PASS = report('PASS');

test('U125 an open task outside any post-merge section fails the gate and is listed by its id', () => {
  const tasks = '## Phase 3: User Story 1\n\n- [X] T010 done\n- [ ] T011 [US1] still open\n';
  assert.deepEqual(gateProblems({ verification: PASS, tasks }), ['open pre-merge task T011']);
});

// U240 and U241 were cases inside U125 until the re-audit T107 (Finding 15) asked for one test per case.
test('U240 a pre-merge heading after a post-merge one ends the exemption', () => {
  // Re-audit T094 Finding 1: this feature's own tasks.md has Phase 8 post-merge, then Phase 9-12 remediation with open tasks.
  const after = '## Phase 8: Landing and post-merge recording\n\n- [ ] T064 owner backfill\n\n## Phase 9: TDD remediation\n\n- [ ] T082 re-audit\n';
  assert.deepEqual(gateProblems({ verification: PASS, tasks: after }), ['open pre-merge task T082']);
});

test('U241 only the exact (post-merge) marker exempts a task; one that mentions post-merge work does not', () => {
  // Re-audit T094 Finding 9.
  const mention = '## Phase 3: User Story 1\n\n- [ ] T011 [US1] prepare post-merge notes\n';
  assert.deepEqual(gateProblems({ verification: PASS, tasks: mention }), ['open pre-merge task T011']);
});

test('U126 an open task under a heading containing Post-merge (any case) does not fail the gate', () => {
  // Lower case, the tasks template's own capitalized heading ("## Phase N+1: Post-merge recording"), and upper case.
  for (const heading of ['Phase 8: Landing and post-merge recording', 'Phase N+1: Post-merge recording', 'Phase 9: POST-MERGE']) {
    const tasks = `## Phase 3\n\n- [X] T010 done\n\n## ${heading}\n\n- [ ] T064 owner backfill\n`;
    assert.deepEqual(gateProblems({ verification: PASS, tasks }), [], heading);
  }
});

test('U127 an open task tagged (post-merge) does not fail the gate', () => {
  const tasks = '## Phase 7: Polish\n\n- [ ] T067 (post-merge) close fork issue #38\n';
  assert.deepEqual(gateProblems({ verification: PASS, tasks }), []);
});

test('U128 tasks ticked [X] and [x] both count as done', () => {
  const tasks = '## Phase 1\n\n- [X] T001 upper\n- [x] T002 lower\n';
  assert.deepEqual(gateProblems({ verification: PASS, tasks }), []);
});

test('U129 a staged file in the fork-main checkout refuses, with the file listed', () => {
  assert.deepEqual(mainBlockers({ staged: ['specs/009-f9/tasks.md'], modified: [], touched: ['specs/011-x/spec.md'] }),
    ['staged in the fork-main checkout: specs/009-f9/tasks.md']);
});

test('U130 an unstaged edit to a file the merge would touch refuses', () => {
  assert.deepEqual(mainBlockers({ staged: [], modified: ['specs/011-x/spec.md'], touched: ['specs/011-x/spec.md'] }),
    ['modified in the fork-main checkout and changed by the merge: specs/011-x/spec.md']);
});

test('U131 an unstaged edit to a file the merge does not touch does not refuse', () => {
  assert.deepEqual(mainBlockers({ staged: [], modified: ['README.md'], touched: ['specs/011-x/spec.md'] }), []);
});

test('U132 phase 2 when origin/main is not a fast-forward of main: stops with merge, never rebase', () => {
  const d = selectPhase({ lane: 'staged', status: SPEC_LANDED, specMerged: true, prMerged: true, ahead: 2, fastForward: false });
  assert.equal(d.action, 'stop');
  assert.match(d.message, /origin\/main is not a fast-forward of main; run git merge --no-ff origin\/main \(never a rebase\), then land again/);
});

// Re-audit T107 Finding 12: upsertLedger had no unit tests of its own.
const LEDGER = '# Staged PRs\n\n| Upstream | Lane | Title | Spec |\n|---|---|---|---|\n| #1 | staged | a | [specs/002-a/](../specs/002-a/) |\n';
const ROW_011 = '| #600 | staged | foo | [specs/011-foo/](../specs/011-foo/) |';

test('U236 upsertLedger appends a new row with no blank line before it, however many newlines the ledger ends with', () => {
  for (const ending of ['\n', '\n\n\n', '']) {
    const text = LEDGER.replace(/\n$/, ending);
    assert.equal(upsertLedger(text, ROW_011), `${LEDGER}${ROW_011}\n`, JSON.stringify(ending));
  }
});

test('U237 upsertLedger replaces the table row with the same Spec link and keeps every other line', () => {
  const old = '| #600 | staged | foo (old) | [specs/011-foo/](../specs/011-foo/) |';
  const text = `${LEDGER}${old}\n| #2 | staged | b | [specs/012-b/](../specs/012-b/) |\n`;
  assert.equal(upsertLedger(text, ROW_011), `${LEDGER}${ROW_011}\n| #2 | staged | b | [specs/012-b/](../specs/012-b/) |\n`);
});

test('U238 upsertLedger leaves a non-table line that mentions the Spec link alone', () => {
  const prose = 'Notes: [specs/011-foo/](../specs/011-foo/) waits on upstream.';
  const text = `${prose}\n\n${LEDGER}`;
  assert.equal(upsertLedger(text, ROW_011), `${prose}\n\n${LEDGER}${ROW_011}\n`);
});

test("U250 ledgerTitle is the fork PR title, or else the spec heading without 'Feature Specification: ', or else the id", () => {
  const spec = '# Feature Specification: Foo bar (one feature per worktree)\n\n**Status**: Draft\n';
  assert.equal(ledgerTitle({ prTitle: '[recipes] Foo bar', specText: spec, id: '011-foo-bar' }), '[recipes] Foo bar');
  assert.equal(ledgerTitle({ prTitle: '', specText: spec, id: '011-foo-bar' }), 'Foo bar (one feature per worktree)');
  assert.equal(ledgerTitle({ prTitle: '', specText: '# foo-bar\n', id: '011-foo-bar' }), 'foo-bar');
  assert.equal(ledgerTitle({ prTitle: '', specText: '**Status**: Draft\n', id: '011-foo-bar' }), '011-foo-bar');
});

// Re-audit T139 Finding 5: no test landed an upstream-bound feature's row, so its PR and Kind cells were unpinned (FR-019).
test('U252 ledgerRow for an upstream-bound feature reads to be opened and own, then the fork PR cells', () => {
  const row = ledgerRow({
    record: { lane: 'upstream' }, id: '011-foo', title: '[recipes] Foo', headSha: 'abcdef123456', date: '2026-12-01', forkPr: 41, mergeSha: '0123abcd',
  });
  assert.equal(row, '| to be opened | own | [recipes] Foo | [specs/011-foo/](../specs/011-foo/) | `abcdef123456` | — | '
    + '2026-12-01 via [fork #41](https://github.com/mfelker/OB1/pull/41) (`0123abcd`) | staged | — |');
});
