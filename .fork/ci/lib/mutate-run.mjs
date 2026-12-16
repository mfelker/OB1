// Run the TDD adapter on the throwaway copy, with a time limit
// (specs/017-tdd-mutation-tool/research.md R2, R6, R7).

import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gitFreeEnv } from './mutate-copy.mjs';

/** The adapter can't be pointed at the copy: the run stops. */
export class RunError extends Error {}

const ADAPTER = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'tdd.mjs');

/** Every process below `root`. The suite runs its tests in process groups of their own, so the group isn't enough. */
function descendants(root) {
  const rows = execFileSync('ps', ['-axo', 'pid=,ppid='], { encoding: 'utf8' }).trim().split('\n').map(l => l.trim().split(/\s+/).map(Number));
  const found = [root];
  for (const pid of found) found.push(...rows.filter(([, parent]) => parent === pid).map(([child]) => child));
  return found;
}

function stopTree(root) {
  for (const pid of descendants(root)) {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      // already gone
    }
  }
}

const running = new Set();

/** Stop every test run that is still going, for an interrupted tool. */
export function stopAll() {
  for (const child of running) stopTree(child.pid);
}

/** The caller's environment, with everything that tests write kept in the run folder. */
function testEnv(run) {
  const { FORK_CI_TEMP_ROOT: _root, ...env } = gitFreeEnv();
  return {
    ...env,
    SPECIFY_FEATURE_DIRECTORY: run.target,
    TMPDIR: run.tmp,
    XDG_CACHE_HOME: run.cache, // the adapter's Python environments
    PYTHONDONTWRITEBYTECODE: '1', // old bytecode would hide a same-size edit (research R3)
  };
}

/** A mutant that prints forever must not exhaust memory; the summary line the verdict needs comes last. */
const MAX_OUTPUT = 50_000_000;

function adapter(run, args, { timeoutSec, maxOutput = MAX_OUTPUT } = {}) {
  return new Promise(done => {
    let output = '';
    const child = spawn(process.execPath, [ADAPTER, ...args], { cwd: run.copy, env: testEnv(run), detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    running.add(child);
    let timedOut = false;
    const timer = timeoutSec && setTimeout(() => {
      timedOut = true;
      stopTree(child.pid);
    }, timeoutSec * 1000);
    for (const stream of [child.stdout, child.stderr]) stream.setEncoding('utf8').on('data', d => { output = (output + d).slice(-maxOutput); });
    child.on('error', err => done({ code: 127, output: err.message }));
    child.on('close', code => {
      clearTimeout(timer);
      running.delete(child);
      done({ code, output, timedOut });
    });
  });
}

/**
 * Point this checkout's adapter at the copy, through a generated plan, and confirm it with `where`.
 * Throws RunError when the adapter would test anything else.
 */
export async function pointAt(run, folder) {
  mkdirSync(run.target, { recursive: true });
  writeFileSync(join(run.target, 'plan.md'), `**Lane**: fork feature\n**Contribution folder**: \`${folder}\`\n**Worktree**: \`${run.copy}\`\n`);
  const { code, output } = await adapter({ ...run, copy: run.dir }, ['where']);
  if (code !== 0) throw new RunError(output.trim().replace(/^tdd: /, ''));
  const { tree, folderExists } = JSON.parse(output);
  if (tree !== run.copy) throw new RunError(`the adapter would test ${tree}, not the copy`);
  if (!folderExists) throw new RunError(`folder not found in tree: ${folder}`);
}

/** Run one relevant test: { file, name }, { file } or { suite: true }. */
export async function runTests(run, test, { timeoutSec, maxOutput }) {
  const path = test.file && join(run.copy, test.file);
  const args = test.suite ? ['suite'] : test.name ? ['single', path, test.name] : ['file', path];
  const start = Date.now();
  const r = await adapter(run, args, { timeoutSec, maxOutput });
  return { ...r, timeoutSec, durationMs: Date.now() - start, ...(test.suite && { showsFailedTests: showsFailedTests(suiteRuntimes(run)) }) };
}

const MIN_LIMIT_SEC = 20;

/** Seconds a mutant's tests may take, from what the same tests took on the unmodified copy; `override` wins. */
export const timeLimit = (baseMs, override) => override ?? Math.max(MIN_LIMIT_SEC, Math.ceil((baseMs * 4) / 1000));

/** run-folder keeps the last 60 lines and 20,000 characters of each runtime's output. */
const KEPT = { lines: 60, chars: 20_000 };
const NAMES_FAILURES = /\b[1-9]\d* failed\b|^ℹ fail [1-9]/m;

/**
 * Whether a suite run without readable counts still shows that tests failed. Node prints its counts before the
 * failures, so many failures push them out of what run-folder keeps. Deno and pytest print them last: without them,
 * no test ran.
 */
export const showsFailedTests = runtimes => runtimes.some(({ kind, outcome, outputExcerpt: text = '' }) => outcome === 'fail'
  && (NAMES_FAILURES.test(text) || (kind === 'node-plain' && (text.split('\n').length >= KEPT.lines || text.length >= KEPT.chars))));

/** The runtimes of the last suite run, from the result file run-folder writes to the temporary folder; [] without one. */
function suiteRuntimes(run) {
  try {
    const folder = readdirSync(run.tmp).find(name => name.startsWith('fork-tdd-suite-'));
    return JSON.parse(readFileSync(join(run.tmp, folder, 'result.json'), 'utf8')).runtimes ?? [];
  } catch {
    return [];
  }
}

/**
 * The failing tests' output of the last suite run. The adapter itself doesn't show it.
 */
export function suiteFailure(run, output) {
  return suiteRuntimes(run).filter(r => r.outcome === 'fail').map(r => r.outputExcerpt).join('\n') || output;
}
