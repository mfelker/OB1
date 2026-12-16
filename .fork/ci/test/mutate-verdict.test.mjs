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
