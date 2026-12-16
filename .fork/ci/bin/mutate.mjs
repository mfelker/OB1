#!/usr/bin/env node
// Mutation tool for the TDD audit: run the auditor's mutants in a throwaway copy
// (specs/017-tdd-mutation-tool/contracts/mutate-cli.md; formats and verdict rules in data-model.md).
import { existsSync, lstatSync, readFileSync, readlinkSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  applyMutant, changesSince, checkSyntax, CopyError, makeRun, removeRun, resetCopy, snapshot, worktreeState,
} from '../lib/mutate-copy.mjs';
import { ListError, parseList } from '../lib/mutate-list.mjs';
import { pointAt, RunError, runTests, stopAll, suiteFailure, timeLimit } from '../lib/mutate-run.mjs';
import {
  baselineProblem, countsOf, databaseReason, judgeSurvivor, judgeTests, nonAssertion, overall, score,
} from '../lib/mutate-verdict.mjs';
import { scanRuntimes } from '../lib/runtimes.mjs';
import { requireFolder, resolveTarget, TargetError } from '../lib/tdd-target.mjs';

const VERSION = '1.0.0';
const REPO_ROOT = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'));
const COULD_NOT_RUN = 'could not run';
const SUITE = { suite: true };
const BASELINE_LIMIT_SEC = 600;
const MAX_LIMIT_SEC = 86_400; // a timer of more than 24.8 days would fire at once
const FAILURE_LINES = 40;

/** A wrong option or path. */
class UsageError extends Error {}

const complain = message => process.stderr.write(`mutate: ${message.replaceAll('\n', ' ')}\n`);
/** `path` relative to the repository when inside it, for messages. */
const shown = path => (path.startsWith(`${REPO_ROOT}${sep}`) ? relative(REPO_ROOT, path) : path);

function readOptions(argv) {
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: Object.fromEntries(['list', 'only', 'report', 'timeout-sec'].map(o => [o, { type: 'string' }])) }));
  } catch (err) {
    throw new UsageError(err.message);
  }
  const seconds = values['timeout-sec'];
  if (seconds !== undefined && !(/^[1-9][0-9]*$/.test(seconds) && Number(seconds) <= MAX_LIMIT_SEC)) {
    throw new UsageError(`--timeout-sec must be a whole number of seconds, from 1 to ${MAX_LIMIT_SEC}: ${seconds}`);
  }
  return { ...values, only: values.only?.split(','), timeoutSec: seconds && Number(seconds) };
}

/** The list's mutants, or just those --only names. */
function readMutants(path, only) {
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    throw new UsageError(`mutant list not found: ${shown(path)}`);
  }
  let mutants;
  try {
    mutants = parseList(text);
  } catch (err) {
    if (err instanceof ListError) throw new UsageError(`${shown(path)}: ${err.message}`);
    throw err;
  }
  const unknown = only?.find(id => !mutants.some(m => m.id === id));
  if (unknown !== undefined) throw new UsageError(`--only: no mutant ${unknown} in ${shown(path)}`);
  return only ? mutants.filter(m => only.includes(m.id)) : mutants;
}

const UNFOLLOWABLE = { ELOOP: 'its links form a loop', ENOTDIR: 'part of it is a file, not a folder' };
const MAX_LINKS = 40;

/** `path` without links and in its true letter case, also when its last parts don't exist yet. */
function realPath(path, links = MAX_LINKS) {
  try {
    return realpathSync.native(path);
  } catch (err) {
    const code = links === 0 ? 'ELOOP' : err.code;
    if (code !== 'ENOENT') throw new UsageError(`cannot follow the path ${shown(path)}: ${UNFOLLOWABLE[code] ?? code}`);
    if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) return realPath(resolve(dirname(path), readlinkSync(path)), links - 1);
    return dirname(path) === path ? path : join(realPath(dirname(path), links), basename(path));
  }
}

/** The report's absolute path, from --report or the default: outside the worktrees, or a JSON file in a feature's tdd folder that isn't the list. */
function reportPath(option, { featureDir, tree }, list) {
  const given = option ?? join(featureDir, 'tdd', 'mutation-report.json');
  const path = realPath(resolve(given));
  const root = [REPO_ROOT, tree].map(realPath).find(r => path.startsWith(`${r}${sep}`));
  const inTdd = dirname(path) === realPath(join(featureDir, 'tdd')) || /^specs\/[^/]+\/tdd\/[^/]+$/.test(root ? relative(root, path) : '');
  if (root && !(inTdd && path.endsWith('.json') && !(option && path === realPath(list)))) {
    throw new UsageError(`${option ? '--report' : 'the report'} must be outside the worktree, or a .json file in a feature's tdd/ folder other than the list: ${shown(given)}`);
  }
  return path;
}

const label = test => (test.suite ? 'full suite' : test.name ?? basename(test.file));

/** The part of a failing run's output that shows the failure, without the run folder's path. */
function decisive(output, run) {
  const lines = output.replaceAll(run.dir, '<run>').trimEnd().split('\n');
  const at = lines.findIndex(l => /Error\b|^E\s/.test(l));
  return (at < 0 ? lines.slice(-FAILURE_LINES) : lines.slice(Math.max(0, at - 2), at - 2 + FAILURE_LINES)).join('\n');
}

const SYNTAX_ORDER = ['failed', 'skipped', 'not available', 'passed'];

/** Tests mutants one at a time in `run`, keeping what it learns about the unmodified code. */
class Session {
  constructor(run, { timeoutSec, suiteUsesDatabase }) {
    Object.assign(this, { run, timeoutSec, suiteUsesDatabase, baselines: new Map(), originals: new Map() });
  }

  /** The adapter's run of `test` on the unmodified copy, done once. */
  async baseline(test) {
    const key = JSON.stringify(test);
    if (!this.baselines.has(key)) {
      resetCopy(this.run);
      this.baselines.set(key, await runTests(this.run, test, { timeoutSec: this.timeoutSec ?? BASELINE_LIMIT_SEC }));
    }
    return this.baselines.get(key);
  }

  /** Run `test` on a clean copy with only `edits` applied. */
  async mutated(test, edits, base) {
    resetCopy(this.run);
    const { refused } = applyMutant(this.run, edits);
    if (refused) throw new CopyError(`could not apply the same edits again: ${refused}`);
    return runTests(this.run, test, { timeoutSec: timeLimit(base.durationMs, this.timeoutSec) });
  }

  /** How each edited file does in its syntax check, worst first. */
  syntax(edits) {
    const files = [...new Set(edits.map(e => e.file))];
    for (const file of files) if (!this.originals.has(file)) this.originals.set(file, checkSyntax(join(this.run.copy, file)));
    applyMutant(this.run, edits);
    const results = files.map(file => ({ file, status: checkSyntax(join(this.run.copy, file), { original: this.originals.get(file) }) }));
    return results.sort((a, b) => SYNTAX_ORDER.indexOf(a.status) - SYNTAX_ORDER.indexOf(b.status))[0];
  }

  /** Why the relevant tests can't judge any mutant, or null. */
  async testProblem(tests) {
    for (const test of tests) {
      const why = databaseReason(test, this) ?? baselineProblem(label(test), await this.baseline(test));
      if (why) return why;
    }
    return null;
  }

  /** The verdict part of one mutant's record. */
  async verdict({ edits, tests }) {
    const couldNot = (reason, more) => ({ verdict: COULD_NOT_RUN, reason, tests: [], ...more });
    resetCopy(this.run);
    const { refused } = applyMutant(this.run, edits);
    if (refused) return couldNot(refused);
    const problem = await this.testProblem(tests);
    if (problem) return couldNot(problem);
    resetCopy(this.run);
    const { file, status: syntaxCheck } = this.syntax(edits);
    if (syntaxCheck === 'failed') return couldNot(`${file} fails its syntax check`, { syntaxCheck });

    const { ran, verdict, reason } = await judgeTests(tests, async test => {
      const base = await this.baseline(test);
      return { base, result: await this.mutated(test, edits, base) };
    });
    const record = { verdict, reason, tests: ran.map(({ test, result }) => ({ ...test, ...countsOf(result.output), durationMs: result.durationMs, limitSec: result.timeoutSec })), syntaxCheck };
    if (verdict === 'survived') return { ...record, ...(await this.recheck(tests, edits)) };
    if (verdict !== 'killed') return record;
    const last = ran.at(-1);
    return { ...record, ...this.evidence(last.test, last.result), suiteOnly: false };
  }

  /** What the full suite makes of a survivor. */
  async recheck(tests, edits) {
    const skip = tests.some(t => t.suite) ? 'the full suite was already the relevant test' : databaseReason(SUITE, this);
    if (skip) return judgeSurvivor({ skip });
    const base = await this.baseline(SUITE);
    if (baselineProblem('the full suite', base)) return judgeSurvivor({ base });
    const result = await this.mutated(SUITE, edits, base);
    const judged = judgeSurvivor({ base, result });
    return judged.suiteOnly ? { ...judged, ...this.evidence(SUITE, result) } : judged;
  }

  /** The failure that shows a kill. Read before the next reset, which empties the temporary folder. */
  evidence(test, result) {
    const output = test.suite ? suiteFailure(this.run, result.output) : result.output;
    return { failure: decisive(output, this.run), nonAssertion: nonAssertion(output) };
  }
}

/** The line printed when a mutant is done. */
function progress({ id, verdict, reason, tests, suiteOnly, nonAssertion: crash, suiteCheck }) {
  const names = tests.map(label);
  const detail = {
    killed: () => `${suiteOnly ? 'full suite only' : names.at(-1)}${crash ? ' (not an assertion)' : ''}`,
    survived: () => `${names.join(', ')}; full suite: ${suiteCheck}`,
    [COULD_NOT_RUN]: () => reason,
  }[verdict]();
  return `[mutate] ${id} ${verdict}: ${detail}\n`;
}

/** Test every mutant; returns { records, failure }. A failure of the tool leaves the rest as could not run. */
async function testAll(session, mutants, print) {
  const records = [];
  let failure = null;
  for (const { tests, ...mutant } of mutants) {
    let result;
    try {
      if (!failure) {
        result = await session.verdict({ ...mutant, tests });
        resetCopy(session.run);
        result.restored = true;
      }
    } catch (err) {
      if (!(err instanceof CopyError)) throw err;
      failure = err.message;
    }
    if (!result?.restored) result = { verdict: COULD_NOT_RUN, reason: `the tool stopped: ${failure}`, tests: [], restored: false };
    records.push({ ...mutant, ...result });
    print(progress(records.at(-1)));
  }
  return { records, failure };
}

const live = { run: null };

/** Ctrl-C or a termination request: stop the tests, remove the run folder, write nothing. */
function interrupt(code) {
  stopAll();
  try {
    if (live.run) removeRun(live.run);
  } catch (err) {
    complain(err.message);
  }
  process.exit(code);
}

async function main(argv) {
  const options = readOptions(argv);
  const target = requireFolder(resolveTarget({ repoRoot: REPO_ROOT }));
  const tree = realpathSync(target.tree);
  const list = options.list ? resolve(options.list) : join(target.featureDir, 'tdd', 'mutants.json');
  const report = reportPath(options.report, target, list);
  if (realPath(report) === realPath(list)) throw new UsageError(`the list and the report are the same file: ${shown(list)}`);
  const mutants = readMutants(list, options.only);
  if (statSync(report, { throwIfNoEntry: false })?.isDirectory()) throw new UsageError(`the report path is a folder: ${shown(report)}`);
  if (!existsSync(dirname(report))) throw new UsageError(`no folder for the report: ${shown(dirname(report))}`);
  const print = text => (options.only ? process.stderr : process.stdout).write(text);

  const started = new Date();
  const own = [list, report].map(p => relative(tree, p));
  const state = worktreeState(tree, { except: own });
  const before = snapshot(tree);
  const verify = scanRuntimes(join(tree, target.folder), target.folder).some(r => r.kind === 'sql' && r.testFiles.length > 0);
  const run = makeRun(tree);
  live.run = run;
  const failures = [];
  let records;
  try {
    await pointAt(run, target.folder);
    const done = await testAll(new Session(run, { timeoutSec: options.timeoutSec, suiteUsesDatabase: verify }), mutants, print);
    records = done.records;
    if (done.failure) failures.push(done.failure);
  } finally {
    // A signal that arrived during a synchronous step is handled first. It is read when the event loop polls, and only
    // the second of two immediates is sure to run after a poll.
    for (let i = 0; i < 2; i++) await new Promise(setImmediate);
    try {
      removeRun(run);
    } catch (err) {
      failures.push(err.message);
    }
    live.run = null;
  }
  const changedInRealWorktree = changesSince(before, tree, { except: relative(tree, report) });
  if (changedInRealWorktree.length) failures.push(`the real worktree changed during the run: ${changedInRealWorktree.join(', ')}`);

  const count = verdict => records.filter(r => r.verdict === verdict).length;
  const counts = { killed: count('killed'), survived: count('survived'), couldNotRun: count(COULD_NOT_RUN), total: records.length };
  const { result, exit } = overall(counts, { toolFailed: failures.length > 0 });
  const content = `${JSON.stringify({
    tool: { name: 'mutate.mjs', version: VERSION },
    feature: shown(target.featureDir), ...state,
    startedAt: started.toISOString(), durationMs: Date.now() - started.getTime(),
    score: score(counts), counts, files: [...new Set(mutants.flatMap(m => m.edits.map(e => e.file)))].sort(), result,
    changedInRealWorktree, skippedLinks: run.skippedLinks, mutants: records,
  }, null, 2)}\n`;
  if (!options.only || options.report) writeFileSync(report, content);
  print(`[mutate] feature=${shown(target.featureDir)} commit=${state.commit}${state.uncommitted ? ' (with uncommitted changes)' : ''}\n`);
  print(`[mutate] ${score(counts)}: killed=${counts.killed} survived=${counts.survived} could-not-run=${counts.couldNotRun} → ${result}\n`);
  if (options.only) process.stdout.write(content);
  failures.forEach(complain);
  return exit;
}

for (const stream of [process.stdout, process.stderr]) stream.on('error', () => {}); // a closed pipe: the report still counts
process.on('SIGHUP', () => interrupt(129));
process.on('SIGINT', () => interrupt(130));
process.on('SIGTERM', () => interrupt(143));
try {
  process.exitCode = await main(process.argv.slice(2));
} catch (err) {
  const known = [UsageError, TargetError, CopyError, RunError].some(type => err instanceof type);
  complain(known ? err.message : `internal error: ${err.stack}`);
  process.exitCode = 2;
}
