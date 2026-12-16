import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  baselineProblem, databaseReason, judge, judgeSurvivor, judgeTests, nonAssertion, overall, score,
} from '../lib/mutate-verdict.mjs';

const COULD_NOT = 'could not run';
/** An adapter run that ended with this summary line. */
const ran = (code, counts, result) => ({ code, timedOut: false, output: `test output\n[tdd] file node-test feature=f folder=x: ${counts} → ${result}\n` });
const PASS_2 = ran(0, 'tests=2 pass=2 fail=0', 'pass');
const FAIL_1 = ran(1, 'tests=2 pass=1 fail=1', 'fail');
const NO_COUNTS = ran(1, 'tests=? pass=? fail=?', 'fail: test counts unreadable');
const ZERO = ran(3, 'tests=0 pass=0 fail=0', 'no tests matched');
const TIMED_OUT = { code: 137, timedOut: true, timeoutSec: 20, output: 'cut off' };

test('S017-U41 at least one reported failure is killed', () => {
  assert.deepEqual(judge(PASS_2, FAIL_1), { verdict: 'killed' });
});

test('S017-U42 a pass with as many passing tests as on the unmodified copy survived', () => {
  assert.deepEqual(judge(PASS_2, PASS_2), { verdict: 'survived' });
});

test('S017-U43 a pass with fewer passing tests than on the unmodified copy could not run', () => {
  const fewer = ran(0, 'tests=2 pass=1 fail=0', 'pass');
  assert.deepEqual(judge(PASS_2, fewer), { verdict: COULD_NOT, reason: 'only 1 of 2 tests passed, and none failed' });
});

test('S017-U44 counts the adapter could not read could not run', () => {
  const expected = { verdict: COULD_NOT, reason: 'the test counts could not be read' };
  assert.deepEqual(judge(PASS_2, NO_COUNTS), expected);
  assert.deepEqual(judge(PASS_2, { code: 1, timedOut: false, output: 'crashed before any summary' }), expected);
  assert.deepEqual(judge(PASS_2, { ...NO_COUNTS, output: `${FAIL_1.output}${NO_COUNTS.output}` }), expected, 'only the last summary counts');
});

test('S017-U45 a non-zero exit with no reported failure could not run', () => {
  const exit7 = ran(1, 'tests=2 pass=2 fail=0', 'fail (exit 7)');
  assert.deepEqual(judge(PASS_2, exit7), { verdict: COULD_NOT, reason: 'the test run failed (exit 1) but reported no failed test' });
});

test('S017-U46 a test that fails or matches nothing on the unmodified copy is a baseline problem, each with its own reason', () => {
  const LABEL = 'a.test.mjs';
  assert.equal(baselineProblem(LABEL, PASS_2), null);
  assert.equal(baselineProblem(LABEL, FAIL_1), 'a.test.mjs fails on the unmodified copy');
  assert.equal(baselineProblem(LABEL, NO_COUNTS), 'a.test.mjs fails on the unmodified copy');
  assert.equal(baselineProblem(LABEL, ZERO), 'a.test.mjs matches no test');
  assert.equal(baselineProblem(LABEL, ran(0, 'tests=1 pass=0 fail=0', 'pass')), 'a.test.mjs has no passing test on the unmodified copy');
  assert.equal(baselineProblem(LABEL, { ...TIMED_OUT, timeoutSec: 600 }), 'a.test.mjs timed out after 600 s on the unmodified copy');
  const unsupported = { code: 4, timedOut: false, output: 'tdd: single unsupported for sql: no named tests\n' };
  assert.equal(baselineProblem(LABEL, unsupported), 'tdd: single unsupported for sql: no named tests');
  assert.equal(baselineProblem(LABEL, { ...unsupported, code: 2, output: 'tdd: file not found: a.test.mjs\n' }), 'tdd: file not found: a.test.mjs');
});

test('S017-U47 a run stopped at the time limit could not run', () => {
  assert.deepEqual(judge(PASS_2, TIMED_OUT), { verdict: COULD_NOT, reason: 'timed out after 20 s' });
  assert.deepEqual(judge(PASS_2, { ...FAIL_1, timedOut: true, timeoutSec: 20 }).verdict, COULD_NOT, 'even with a failure printed before the limit');
});

test('S017-U48 a relevant test that needs a database is named as such', () => {
  const sql = { file: 'recipes/x/tests/verify.sql' };
  assert.equal(databaseReason(sql, { suiteUsesDatabase: true }), 'recipes/x/tests/verify.sql needs a database');
  assert.equal(databaseReason({ suite: true }, { suiteUsesDatabase: true }), 'the full suite needs a database');
  assert.equal(databaseReason({ suite: true }, { suiteUsesDatabase: false }), null);
  assert.equal(databaseReason({ file: 'a.test.mjs' }, { suiteUsesDatabase: true }), null);
});

test('S017-U49 an assertion failure is told apart from any other error in Node, Deno and pytest output', () => {
  const assertions = {
    node: "  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:\n    code: 'ERR_ASSERTION',",
    deno: 'error: AssertionError: Values are not equal.',
    'pytest, bare assert': 'E       assert False\nE        +  where False = f(1)',
    'pytest, raises': "E       Failed: DID NOT RAISE <class 'ValueError'>",
  };
  const others = {
    'node, missing export': "  SyntaxError: The requested module './m.mjs' does not provide an export named 'f'",
    'deno, crash': "error: TypeError: Cannot read properties of undefined (reading 'x')",
    'pytest, crash': 'E       KeyError: 1\n    assert f(1)',
  };
  for (const [what, output] of Object.entries(assertions)) assert.equal(nonAssertion(output), false, what);
  for (const [what, output] of Object.entries(others)) assert.equal(nonAssertion(output), true, what);
});

test('S017-U50 the first relevant test that fails or is unclear decides, and later ones do not run', async () => {
  const runs = { pass: PASS_2, fail: FAIL_1, unclear: NO_COUNTS };
  const decide = tests => judgeTests(tests, async t => ({ base: PASS_2, result: runs[t] }));
  const outcome = async tests => { const r = await decide(tests); return [r.verdict, r.ran.map(x => x.test)]; };
  assert.deepEqual(await outcome(['pass', 'fail', 'unclear']), ['killed', ['pass', 'fail']]);
  assert.deepEqual(await outcome(['unclear', 'fail']), [COULD_NOT, ['unclear']]);
  assert.deepEqual(await outcome(['pass', 'pass']), ['survived', ['pass', 'pass']]);
  assert.equal((await decide(['unclear'])).reason, 'the test counts could not be read');
});

test('S017-U51 a survivor the full suite fails on is killed, marked suiteOnly', () => {
  assert.deepEqual(judgeSurvivor({ base: PASS_2, result: FAIL_1 }), { verdict: 'killed', suiteOnly: true });
});

test('S017-U52 a survivor stays survived, saying whether the full suite passed or why it was no help', () => {
  const check = input => { const r = judgeSurvivor(input); assert.equal(r.verdict, 'survived'); return r.suiteCheck; };
  assert.equal(check({ base: PASS_2, result: PASS_2 }), 'passed');
  assert.equal(check({ skip: 'the full suite was already the relevant test' }), 'not rechecked: the full suite was already the relevant test');
  assert.equal(check({ skip: 'the full suite needs a database' }), 'not rechecked: the full suite needs a database');
  assert.equal(check({ base: FAIL_1 }), 'not rechecked: the full suite fails on the unmodified copy');
  assert.equal(check({ base: PASS_2, result: TIMED_OUT }), 'unclear: timed out after 20 s');
  assert.equal(check({ base: PASS_2, result: NO_COUNTS }), 'unclear: the test counts could not be read');
});

test('S017-U53 the score is a sample that leaves out mutants that could not run', () => {
  assert.equal(score({ killed: 38, survived: 3, couldNotRun: 4 }), 'sampled 38/41');
  assert.equal(score({ killed: 0, survived: 2, couldNotRun: 0 }), 'sampled 0/2');
});

test('S017-U54 with nothing killed or survived the score is unmeasured', () => {
  assert.equal(score({ killed: 0, survived: 0, couldNotRun: 2 }), 'unmeasured');
});

test('S017-U55 each overall result has its own exit code', () => {
  assert.deepEqual(overall({ killed: 2, survived: 0, couldNotRun: 0 }), { result: 'all-killed', exit: 0 });
  assert.deepEqual(overall({ killed: 2, survived: 1, couldNotRun: 0 }), { result: 'survived', exit: 1 });
  assert.deepEqual(overall({ killed: 2, survived: 0, couldNotRun: 1 }), { result: 'could-not-run', exit: 3 });
  assert.deepEqual(overall({ killed: 2, survived: 1, couldNotRun: 1 }), { result: 'survived-and-could-not-run', exit: 4 });
});

test('S017-U56 a failure of the tool wins over every other result', () => {
  for (const counts of [{ killed: 1, survived: 0, couldNotRun: 0 }, { killed: 0, survived: 1, couldNotRun: 1 }]) {
    assert.deepEqual(overall(counts, { toolFailed: true }), { result: 'tool-failed', exit: 2 });
  }
});

test('S017-U107 a test that passed without counts on the unmodified copy is named as such, not as having no passing test', () => {
  const uncounted = ran(0, 'tests=? pass=? fail=?', 'pass');
  assert.equal(baselineProblem('full suite', uncounted), 'full suite passed on the unmodified copy, but its test counts could not be read');
  assert.equal(judgeSurvivor({ base: uncounted }).suiteCheck, 'not rechecked: the full suite passed on the unmodified copy, but its test counts could not be read');
});
