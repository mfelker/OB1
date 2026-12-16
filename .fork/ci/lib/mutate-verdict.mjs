// Verdicts, score and overall result of a mutation run: results in, words out, no I/O
// (specs/017-tdd-mutation-tool/data-model.md, "Verdict rules").

/** The last `tests=N pass=N fail=N` of the adapter's summary line, as numbers; null when there is none to read. */
export function countsOf(output) {
  const summary = output.split('\n').findLast(l => l.startsWith('[tdd] ')) ?? '';
  const m = /tests=(\d+) pass=(\d+) fail=(\d+) → /.exec(summary);
  return m ? { tests: Number(m[1]), passed: Number(m[2]), failed: Number(m[3]) } : null;
}

/** The adapter keeps only the end of a suite's output, so many failures push the counts out; it still says that tests failed. */
const SUITE_FAILED = /^\[tdd\] suite .*tests=\? .* → fail: tests failed/m;

const couldNot = reason => ({ verdict: 'could not run', reason });

/** One relevant test's verdict on a mutant, from its adapter runs on the unmodified copy and on the mutant. */
export function judge(base, result) {
  if (result.timedOut) return couldNot(`timed out after ${result.timeoutSec} s`);
  const counts = countsOf(result.output);
  if (!counts && SUITE_FAILED.test(result.output)) return { verdict: 'killed' };
  if (!counts) return couldNot('the test counts could not be read');
  if (counts.failed > 0) return { verdict: 'killed' };
  if (result.code !== 0) return couldNot(`the test run failed (exit ${result.code}) but reported no failed test`);
  const before = countsOf(base.output).passed;
  if (counts.passed < before) return couldNot(`only ${counts.passed} of ${before} tests passed, and none failed`);
  return { verdict: 'survived' };
}

/** Why the relevant test `label` can't judge any mutant, from its run on the unmodified copy; null when it can. */
export function baselineProblem(label, base) {
  if (base.timedOut) return `${label} timed out after ${base.timeoutSec} s on the unmodified copy`;
  if (base.code === 3) return `${label} matches no test`;
  if (base.code === 2 || base.code === 4) return base.output.trim().split('\n').at(-1); // the adapter's own message
  if (base.code !== 0) return `${label} fails on the unmodified copy`;
  if (!(countsOf(base.output)?.passed > 0)) return `${label} has no passing test on the unmodified copy`;
  return null;
}

/** Why a relevant test can't run in a copy of the files alone, or null: SQL checks need a database. */
export function databaseReason(test, { suiteUsesDatabase }) {
  if (test.suite) return suiteUsesDatabase ? 'the full suite needs a database' : null;
  return test.file.endsWith('.sql') ? `${test.file} needs a database` : null;
}

/** True when a failing run's output shows no assertion failure, so the mutant may just be broken code. */
export const nonAssertion = output => !/\bAssertionError\b|^E\s+(assert\b|Failed: DID NOT RAISE)/m.test(output);

/**
 * A mutant's verdict over its relevant tests, in order, stopping at the first that decides.
 * `run(test)` gives { base, result }; `ran` lists each test that ran with its result.
 */
export async function judgeTests(tests, run) {
  const ran = [];
  for (const test of tests) {
    const { base, result } = await run(test);
    ran.push({ test, result });
    const verdict = judge(base, result);
    if (verdict.verdict !== 'survived') return { ...verdict, ran };
  }
  return { verdict: 'survived', ran };
}

/** What the full suite makes of a survivor. `skip` says why it isn't used; a suite that is red unmodified isn't either. */
export function judgeSurvivor({ skip, base, result }) {
  const why = skip ?? baselineProblem('the full suite', base);
  if (why) return { verdict: 'survived', suiteCheck: `not rechecked: ${why}` };
  const { verdict, reason } = judge(base, result);
  if (verdict === 'killed') return { verdict, suiteOnly: true };
  return { verdict: 'survived', suiteCheck: reason ? `unclear: ${reason}` : 'passed' };
}

/** `sampled K/N` over the mutants that were killed or survived; `unmeasured` when there are none. */
export const score = ({ killed, survived }) => (killed + survived === 0 ? 'unmeasured' : `sampled ${killed}/${killed + survived}`);

/** The run's overall result and exit code. */
export function overall({ survived, couldNotRun }, { toolFailed = false } = {}) {
  if (toolFailed) return { result: 'tool-failed', exit: 2 };
  if (survived && couldNotRun) return { result: 'survived-and-could-not-run', exit: 4 };
  if (couldNotRun) return { result: 'could-not-run', exit: 3 };
  return survived ? { result: 'survived', exit: 1 } : { result: 'all-killed', exit: 0 };
}
