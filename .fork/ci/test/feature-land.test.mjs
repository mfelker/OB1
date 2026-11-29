import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gateProblems, mainBlockers, selectPhase } from '../lib/feature-land.mjs';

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
  // A pre-merge heading after a post-merge one ends the exemption (re-audit T094 Finding 1): this
  // feature's own tasks.md has Phase 8 post-merge, then Phase 9-11 remediation with open tasks.
  const after = '## Phase 8: Landing and post-merge recording\n\n- [ ] T064 owner backfill\n\n## Phase 9: TDD remediation\n\n- [ ] T082 re-audit\n';
  assert.deepEqual(gateProblems({ verification: PASS, tasks: after }), ['open pre-merge task T082'], 'a later pre-merge section');
  // Only the exact marker `(post-merge)` exempts a task; mentioning post-merge work does not (re-audit T094 Finding 9).
  const mention = '## Phase 3: User Story 1\n\n- [ ] T011 [US1] prepare post-merge notes\n';
  assert.deepEqual(gateProblems({ verification: PASS, tasks: mention }), ['open pre-merge task T011'], 'a task that only mentions post-merge');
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
