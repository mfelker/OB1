// The throwaway copy a mutation run works on: make, change, reset, remove
// (specs/017-tdd-mutation-tool/research.md R1, R3, R4).

import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants, copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, isAbsolute, join, normalize, sep } from 'node:path';
import { SQL_VERIFY, TEST_PATTERNS } from './runtimes.mjs';

/** The copy can't be made, reset or removed: the run stops. */
export class CopyError extends Error {}

/** The environment without the GIT_* variables that would point git at another repository. */
export const gitFreeEnv = () => Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));

/** No hooks, signing, line-ending changes or file monitor, and a fixed identity, whatever the user's own git settings say. */
const FLAGS = ['core.hooksPath=/dev/null', 'commit.gpgsign=false', 'core.autocrlf=false', 'core.fsmonitor=false', 'user.name=mutate', 'user.email=mutate@example.test'];

const git = (cwd, args) => execFileSync('git', [...FLAGS.flatMap(f => ['-c', f]), ...args], {
  cwd, encoding: 'utf8', env: gitFreeEnv(), maxBuffer: 2 ** 30, stdio: ['ignore', 'pipe', 'pipe'],
});

/** The files of the feature's tree that exist now, relative to it. */
function filesOf(tree) {
  const listed = git(tree, ['ls-files', '-z', '--cached', '--others', '--exclude-standard']).split('\0');
  return [...new Set(listed)].sort().filter(f => f !== '' && lstatSync(join(tree, f), { throwIfNoEntry: false })?.isDirectory() === false);
}

/** True for a relative link at `file` whose target is inside the tree. An absolute one would lead back to the real worktree. */
const staysInside = (file, target) => !isAbsolute(target) && !join(dirname(file), target).startsWith('..');

/** The last line of an error's message: for a failed git command, what git said. */
const lastLine = err => err.message.trim().split('\n').at(-1);

/** Make the run folder with a copy of the worktree `tree`. */
export function makeRun(tree) {
  const real = realpathSync(tree);
  const temp = realpathSync(tmpdir());
  if (temp === real || temp.startsWith(`${real}${sep}`)) throw new CopyError(`the temporary folder is inside the worktree: ${temp}`);
  const dir = mkdtempSync(join(temp, 'fork-mutate-'));
  const run = { dir, tree: real, copy: join(dir, 'copy'), tmp: join(dir, 'tmp'), cache: join(dir, 'cache'), target: join(dir, 'target'), gitState: join(dir, 'git-state'), skippedLinks: [] };
  try {
    fill(run);
  } catch (err) {
    removeTree(dir);
    throw new CopyError(`could not make the copy: ${lastLine(err)}`);
  }
  return run;
}

/** Copy the feature's tree into the run folder and commit it there. */
function fill(run) {
  for (const path of [run.copy, run.tmp, run.cache]) mkdirSync(path);
  for (const file of filesOf(run.tree)) {
    mkdirSync(dirname(join(run.copy, file)), { recursive: true });
    const from = join(run.tree, file);
    if (!lstatSync(from).isSymbolicLink()) copyFileSync(from, join(run.copy, file), constants.COPYFILE_FICLONE);
    else if (staysInside(file, readlinkSync(from))) symlinkSync(readlinkSync(from), join(run.copy, file));
    else run.skippedLinks.push(file);
  }
  git(run.copy, ['init', '-q', '-b', 'main']);
  writeFileSync(join(run.copy, '.git', 'info', 'attributes'), '* -text -ident -filter -working-tree-encoding\n'); // exact bytes
  git(run.copy, ['add', '--all', '--force']);
  git(run.copy, ['commit', '-q', '--allow-empty', '-m', 'the code under test']);
  run.base = git(run.copy, ['rev-parse', 'HEAD']).trim();
  cpSync(join(run.copy, '.git'), run.gitState, { recursive: true, filter: path => basename(path) !== OBJECTS });
}

const ignoredByGit = (tree, file) => {
  try {
    git(tree, ['check-ignore', '-q', '--', file]);
    return true;
  } catch {
    return false;
  }
};

/** True for a name that any of fork-ci's runtimes would run as a test. */
const isTest = file => Object.values(TEST_PATTERNS).some(rx => rx.test(basename(file))) || `/${file}`.endsWith(`/${SQL_VERIFY}`);

/** Why `file` can't be mutated, or null. */
function fileProblem(run, file) {
  const inside = normalize(file);
  if (isAbsolute(file) || inside === '..' || inside.startsWith(`..${sep}`) || inside.split(sep)[0] === '.git') return `${file} is outside the feature's tree`;
  if (run.skippedLinks.includes(inside)) return `${file} is a link that leads outside the tree`;
  const path = join(run.copy, inside);
  if (!existsSync(path)) return ignoredByGit(run.tree, inside) ? `${file} is ignored by git` : `${file} does not exist`;
  if (realpathSync(path) !== path) return `${file} is reached through a link; edit the file it points to`;
  if (!lstatSync(path).isFile()) return `${file} is not a regular file`;
  return isTest(inside) ? `${file} is a test file` : null;
}

/** How often `find` occurs in `text`, overlapping matches included. */
function countIn(text, find) {
  let count = 0;
  for (let at = text.indexOf(find); at >= 0; at = text.indexOf(find, at + 1)) count++;
  return count;
}

/** Files that git reports as changed in a repository, new ones included. */
const changedFiles = dir => git(dir, ['status', '--porcelain', '-z', '--no-renames', '--untracked-files=all'])
  .split('\0').filter(Boolean).map(l => l.slice(3));

/** Why the copy does not differ from the unmodified code by exactly `expected` (file → text), or null. */
export function confirmEdits(run, expected) {
  const changed = changedFiles(run.copy);
  const extra = changed.find(f => !expected.has(f));
  const unseen = [...expected.keys()].find(f => !changed.includes(f));
  const wrong = [...expected].find(([f, text]) => readFileSync(join(run.copy, f), 'utf8') !== text)?.[0];
  const why = (extra && `${extra} changed too`) ?? (wrong && `${wrong} is not as expected`) ?? (unseen && `git sees no change in ${unseen}`);
  return why ? `the edit could not be confirmed: ${why}` : null;
}

/**
 * Apply one mutant's edits to the copy. Returns { files } or, when an edit can't be applied, { refused: reason }.
 */
export function applyMutant(run, edits) {
  const files = [...new Set(edits.map(e => e.file))];
  const edited = new Map(); // written only once every edit is known to be good
  for (const file of files) {
    const refused = fileProblem(run, file);
    if (refused) return { refused };
    const bytes = readFileSync(join(run.copy, file));
    let text = bytes.toString('utf8');
    if (!Buffer.from(text).equals(bytes)) return { refused: `${file} is not UTF-8 text` };
    const spans = [];
    for (const { find, replace } of edits.filter(e => e.file === file)) {
      if (find === replace) return { refused: `the edit changes nothing in ${file}` };
      const count = countIn(text, find);
      if (count !== 1) return { refused: `text found ${count} times in ${file}` };
      const start = text.indexOf(find);
      spans.push({ start, end: start + find.length, replace });
    }
    spans.sort((a, b) => a.start - b.start);
    if (spans.some((s, i) => i > 0 && s.start < spans[i - 1].end)) return { refused: `two edits overlap in ${file}` };
    for (const { start, end, replace } of spans.reverse()) text = text.slice(0, start) + replace + text.slice(end);
    edited.set(file, text);
  }
  for (const [file, text] of edited) writeFileSync(join(run.copy, file), text);
  const refused = confirmEdits(run, edited);
  return refused ? { refused } : { files };
}

/** Delete `path`, making folders a test left read-only writable first. */
function removeTree(path) {
  try {
    rmSync(path, { recursive: true, force: true });
  } catch {
    execFileSync('chmod', ['-R', 'u+rwX', path], { stdio: 'ignore' });
    rmSync(path, { recursive: true, force: true });
  }
}

const OBJECTS = 'objects';
/** The adapter's Python environments: kept, because making one for every mutant would mean a pip install each time. */
const ADAPTER_CACHE = 'fork-tdd';

/** Make everything in `gitDir` but its objects what it was in `saved`: refs, index, settings, hooks. */
function replaceGitState(saved, gitDir) {
  for (const name of readdirSync(gitDir)) if (name !== OBJECTS) removeTree(join(gitDir, name));
  cpSync(saved, gitDir, { recursive: true, preserveTimestamps: true });
}

/** Put the copy back to the unmodified code and confirm it. Throws CopyError when that fails. */
export function resetCopy(run) {
  try {
    replaceGitState(run.gitState, join(run.copy, '.git')); // also drops a lock left by a git command that was killed
    git(run.copy, ['reset', '-q', '--hard', run.base]);
    git(run.copy, ['clean', '-ffdxq']);
    for (const name of readdirSync(run.tmp)) removeTree(join(run.tmp, name));
    for (const name of readdirSync(run.cache)) if (name !== ADAPTER_CACHE) removeTree(join(run.cache, name));
  } catch (err) {
    throw new CopyError(`could not reset the copy: ${lastLine(err)}`);
  }
  const left = git(run.copy, ['status', '--porcelain', '--ignored', '--untracked-files=all']).trim();
  if (left) throw new CopyError(`could not reset the copy: still changed: ${left.split('\n')[0]}`);
}

/** Delete the run folder. Throws CopyError, naming it, when that fails. */
export function removeRun(run) {
  try {
    removeTree(run.dir);
  } catch {
    throw new CopyError(`could not remove ${run.dir}; it is safe to delete`);
  }
}
const CHECKS = {
  js: path => [process.execPath, '--check', path],
  py: path => ['python3', '-I', '-c', 'import ast, sys; ast.parse(open(sys.argv[1], "rb").read())', path],
  sh: path => ['bash', '-n', path],
  json: path => [process.execPath, '-e', 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))', path],
};
const CHECK_FOR = { '.js': 'js', '.mjs': 'js', '.cjs': 'js', '.py': 'py', '.sh': 'sh', '.json': 'json' };

const DENO = new Set(['.ts', '.tsx', '.jsx']);

/**
 * Parse one file with its own language's parser: `passed`, `failed`, or `not available` without one.
 * `skipped` when the `original` file failed too: the check doesn't understand this file. */
export function checkSyntax(path, { env = process.env, original } = {}) {
  if (original === 'failed') return 'skipped';
  const ext = extname(path);
  if (DENO.has(ext)) {
    const argv = ['fmt', '--check', '--no-config', '--ext', ext.slice(1), '-'];
    const r = spawnSync('deno', argv, { env, input: readFileSync(path), encoding: 'utf8' });
    if (r.error) return 'not available';
    return r.stderr.includes('SyntaxError') ? 'failed' : 'passed'; // exit 1 also means "not formatted"
  }
  if (!(ext in CHECK_FOR)) return 'not available';
  const [cmd, ...args] = CHECKS[CHECK_FOR[ext]](path);
  const r = spawnSync(cmd, args, { env, stdio: 'ignore' });
  if (r.error) return 'not available';
  return r.status === 0 ? 'passed' : 'failed';
}

/** The worktree's commit, and whether anything but the `except` files is uncommitted. */
export function worktreeState(tree, { except }) {
  const changed = changedFiles(tree).filter(f => !except.includes(f));
  return { commit: git(tree, ['rev-parse', '--short', 'HEAD']).trim(), uncommitted: changed.length > 0 };
}

/** Ignored files that stand on their own, such as `.env`; ignored folders are not looked into. Finder writes .DS_Store at will. */
function ignoredFiles(tree) {
  return git(tree, ['ls-files', '-z', '--others', '--ignored', '--exclude-standard', '--directory']).split('\0')
    .filter(f => f !== '' && !f.endsWith('/') && basename(f) !== '.DS_Store');
}

function hashOf(path, file) {
  try {
    return createHash('sha256').update(readFileSync(path)).digest('hex');
  } catch (err) {
    throw new CopyError(`could not read ${file} in the worktree (${err.code})`);
  }
}

/** What each file of the worktree is now: mode and content hash, or a link's target. */
export function snapshot(tree) {
  const describe = (f, contentOf) => {
    const path = join(tree, f);
    const st = lstatSync(path);
    return [f, st.isSymbolicLink() ? `-> ${readlinkSync(path)}` : `${st.mode} ${contentOf(path, st)}`];
  };
  return new Map([
    ...filesOf(tree).map(f => describe(f, path => hashOf(path, f))),
    ...ignoredFiles(tree).map(f => describe(f, (path, st) => {
      try {
        return hashOf(path, f);
      } catch {
        return `${st.size} ${st.mtimeMs}`; // not readable, or too big to read: nothing better to go by
      }
    })),
  ]);
}

/** The worktree's differences from an earlier snapshot, as `added|changed|deleted <file>`; `except` is the run report. */
export function changesSince(before, tree, { except } = {}) {
  const now = snapshot(tree);
  const out = [];
  for (const [f, v] of now) if (before.get(f) !== v) out.push(`${before.has(f) ? 'changed' : 'added'} ${f}`);
  for (const f of before.keys()) if (!now.has(f)) out.push(`deleted ${f}`);
  return out.filter(c => c.slice(c.indexOf(' ') + 1) !== except).sort();
}
