// Run the TDD adapter on the throwaway copy, with a time limit
// (specs/017-tdd-mutation-tool/research.md R2, R6, R7).

import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gitFreeEnv } from './mutate-copy.mjs';

/** The adapter can't be pointed at the copy: the run stops. */
export class RunError extends Error {}

const ADAPTER = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'tdd.mjs');

/** The caller's environment, with everything that tests write kept in the run folder. */
function testEnv(run) {
  const { FORK_CI_TEMP_ROOT: _root, ...env } = gitFreeEnv();
  return {
    ...env,
    SPECIFY_FEATURE_DIRECTORY: run.target,
    TMPDIR: run.tmp,
    XDG_CACHE_HOME: join(run.dir, 'cache'), // the adapter's Python environments
    PYTHONDONTWRITEBYTECODE: '1', // old bytecode would hide a same-size edit (research R3)
  };
}

function adapter(run, args, timeoutSec) {
  return new Promise(done => {
    let output = '';
    const child = spawn(process.execPath, [ADAPTER, ...args], { cwd: run.copy, env: testEnv(run), detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let timedOut = false;
    const timer = timeoutSec && setTimeout(() => {
      timedOut = true;
      process.kill(-child.pid, 'SIGKILL');
    }, timeoutSec * 1000);
    for (const stream of [child.stdout, child.stderr]) stream.setEncoding('utf8').on('data', d => { output += d; });
    child.on('error', err => done({ code: 127, output: err.message }));
    child.on('close', code => {
      clearTimeout(timer);
      done({ code, output, timedOut });
    });
  });
}

/**
 * Point this checkout's adapter at the copy, through a generated plan, and confirm it with `where`.
 * Throws RunError when the adapter would test anything else.
 */
export async function pointAt(run, folder, { expected = run.copy } = {}) {
  mkdirSync(run.target, { recursive: true });
  writeFileSync(join(run.target, 'plan.md'), `**Lane**: fork feature\n**Contribution folder**: \`${folder}\`\n**Worktree**: \`${run.copy}\`\n`);
  const { code, output } = await adapter({ ...run, copy: run.dir }, ['where']);
  if (code !== 0) throw new RunError(output.trim().replace(/^tdd: /, ''));
  const { tree, folderExists } = JSON.parse(output);
  if (tree !== expected) throw new RunError(`the adapter would test ${tree}, not the copy`);
  if (!folderExists) throw new RunError(`folder not found in tree: ${folder}`);
}
/** Run one relevant test: { file, name }, { file } or { suite: true }. */
export async function runTests(run, test, { timeoutSec }) {
  const path = test.file && join(run.copy, test.file);
  const args = test.suite ? ['suite'] : test.name ? ['single', path, test.name] : ['file', path];
  const start = Date.now();
  const r = await adapter(run, args, timeoutSec);
  return { ...r, timeoutSec, durationMs: Date.now() - start };
}
export const timeLimit = () => { throw new Error('not implemented: timeLimit'); };
export const suiteFailure = () => { throw new Error('not implemented: suiteFailure'); };
