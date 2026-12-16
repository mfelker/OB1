// Verdicts, score and overall result of a mutation run: results in, words out, no I/O
// (specs/017-tdd-mutation-tool/data-model.md, "Verdict rules").

/** The last `tests=N pass=N fail=N` of the adapter's summary line, as numbers; null when there is none to read. */
export function countsOf(output) {
  const summary = output.split('\n').findLast(l => l.startsWith('[tdd] ')) ?? '';
  const m = /tests=(\d+) pass=(\d+) fail=(\d+) → /.exec(summary);
  return m ? { tests: Number(m[1]), passed: Number(m[2]), failed: Number(m[3]) } : null;
}

const couldNot = reason => ({ verdict: 'could not run', reason });

/** One relevant test's verdict on a mutant, from its adapter runs on the unmodified copy and on the mutant. */
export function judge(base, result) {
  const counts = countsOf(result.output);
  if (!counts) return couldNot('the test counts could not be read');
  if (counts.failed > 0) return { verdict: 'killed' };
  if (result.code !== 0) return couldNot(`the test run failed (exit ${result.code}) but reported no failed test`);
  const before = countsOf(base.output).passed;
  if (counts.passed < before) return couldNot(`only ${counts.passed} of ${before} tests passed, and none failed`);
  return { verdict: 'survived' };
}
export const baselineProblem = () => { throw new Error('not implemented: baselineProblem'); };
export const databaseReason = () => { throw new Error('not implemented: databaseReason'); };
export const nonAssertion = () => { throw new Error('not implemented: nonAssertion'); };
export const judgeTests = () => { throw new Error('not implemented: judgeTests'); };
export const judgeSurvivor = () => { throw new Error('not implemented: judgeSurvivor'); };
export const score = () => { throw new Error('not implemented: score'); };
export const overall = () => { throw new Error('not implemented: overall'); };
