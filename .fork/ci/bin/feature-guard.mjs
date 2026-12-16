#!/usr/bin/env node
// Spec 010 parallel-sessions guard CLI (contracts/guard.md). Modes: --hook (agent file writes),
// --bash-pre / --bash-post (agent shell commands), --staged (git pre-commit). Fails closed.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';

const lib = async name => import(new URL(`../lib/${name}`, import.meta.url));

const denyJson = reason =>
  JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } });

/** Spec folder names that exist on main or in the checkout. */
async function existingFolders(root) {
  const { git } = await lib('feature-git.mjs');
  const onMain = git(root, ['ls-tree', '--name-only', 'main', 'specs/'])
    .split('\n').filter(Boolean).map(p => p.replace(/^specs\//, ''));
  const local = existsSync(join(root, 'specs')) ? readdirSync(join(root, 'specs')) : [];
  return new Set([...onMain, ...local]);
}

/** Of the spec folders `relPaths` touch, those whose Status on main is Landed (spec 016). The checkout's own copy may
 *  predate the landing. This only words a refusal, so a Status that can't be read counts as not landed. */
async function landedSpecs(root, relPaths) {
  const { git } = await lib('feature-git.mjs');
  const { parseStatus, statusOf } = await lib('feature-model.mjs');
  const { specFolder } = await lib('feature-guard.mjs');
  const isLanded = id => {
    try {
      return parseStatus(statusOf(git(root, ['show', `main:specs/${id}/spec.md`])) ?? '')?.kind === 'landed';
    } catch {
      return false;
    }
  };
  return new Set([...new Set(relPaths.map(specFolder).filter(Boolean))].filter(isLanded));
}

/** The file text a Write, Edit or MultiEdit would leave, from the hook's tool_input and the current file. */
function contentAfter(toolInput, file) {
  if (typeof toolInput.content === 'string') return toolInput.content;
  let text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  for (const e of toolInput.edits ?? [toolInput]) {
    text = e.replace_all ? text.split(e.old_string).join(e.new_string) : text.replace(e.old_string, e.new_string);
  }
  return text;
}

/** The feature_directory a write of .specify/feature.json would leave, or null when it leaves none. */
function activeAfter(toolInput, file) {
  try {
    return JSON.parse(contentAfter(toolInput, file)).feature_directory ?? null;
  } catch {
    return null;
  }
}

async function hook() {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const { repoRelative } = await lib('principle-v-paths.mjs');
  const { holder } = await lib('feature-state.mjs');
  const { decide } = await lib('feature-guard.mjs');
  const { root, relPath } = repoRelative(input.tool_input?.file_path ?? input.tool_input?.notebook_path, input.cwd);
  if (relPath === null) return;
  const newActive = relPath === '.specify/feature.json' ? activeAfter(input.tool_input, join(root, relPath)) : undefined;
  const d = decide({ relPath, holder: holder(root), newActive, folders: await existingFolders(root), landed: await landedSpecs(root, [relPath]) });
  if (!d.allowed) console.log(denyJson(d.reason));
}

/** Spec 013: a cwd that was removed (land removed its worktree) has no active feature to protect. Only an absolute
 *  path that does not exist counts; an absent or relative cwd is bad input and still fails closed (FR-006). */
const cwdRemoved = cwd => typeof cwd === 'string' && isAbsolute(cwd) && !existsSync(cwd);
const removedCwdNote = (hookEventName, cwd) => JSON.stringify({ hookSpecificOutput: { hookEventName,
  additionalContext: `feature-guard: the working directory ${cwd} no longer exists (was its worktree removed?); the active feature was not checked. cd to a checkout to restore the check.` } });

/** PreToolUse on Bash: owner-only commands are denied everywhere (FR-025). */
async function bashPre() {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const { ownerOnlyCommand, writesActiveFeature } = await lib('feature-shell.mjs');
  const owner = ownerOnlyCommand(input.tool_input?.command ?? '');
  if (owner) return console.log(denyJson(`only the owner may run feature.mjs ${owner}; ask the owner to run it in their own terminal`));
  if (cwdRemoved(input.cwd)) return console.log(removedCwdNote('PreToolUse', input.cwd));
  const { holder, writeSnapshot, activePath, pruneSnapshots } = await lib('feature-state.mjs');
  const root = (await lib('feature-git.mjs')).toplevel(input.cwd);
  const held = holder(root);
  if (held && writesActiveFeature(input.tool_input?.command ?? '')) {
    const name = held.replace(/^specs\//, '');
    return console.log(denyJson(`this checkout is held by ${name}; a shell command may not change .specify/feature.json. For a new feature run feature.mjs new; to switch, ask the owner to release ${name}, then run feature.mjs set <id>`));
  }
  const file = activePath(root);
  pruneSnapshots(await stateDir(root)); // data-model Shell snapshot: older than 24 h, removed by the next pre-hook (U222)
  writeSnapshot(await stateDir(root), {
    sessionId: input.session_id, toolUseId: input.tool_use_id, checkout: root, holder: held,
    featureJson: existsSync(file) ? readFileSync(file, 'utf8') : null,
  });
}

/** PostToolUse on Bash: undo a change of a held checkout's active feature (FR-011, research R3). */
async function bashPost() {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  if (cwdRemoved(input.cwd)) return console.log(removedCwdNote('PostToolUse', input.cwd));
  const { activePath, deleteSnapshot, findSnapshot } = await lib('feature-state.mjs');
  const root = (await lib('feature-git.mjs')).toplevel(input.cwd);
  const snap = findSnapshot(await stateDir(root), { sessionId: input.session_id, toolUseId: input.tool_use_id });
  if (!snap) {
    return console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse',
      additionalContext: 'feature-guard could not check whether this command changed the active feature (no snapshot from before it); run node .fork/ci/bin/feature.mjs where' } }));
  }
  deleteSnapshot(await stateDir(root), { sessionId: input.session_id, toolUseId: input.tool_use_id });
  if (!snap.holder) return;
  if (!existsSync(snap.checkout)) return; // the command removed that checkout: no active feature left to restore
  const file = activePath(snap.checkout); // the checkout snapshotted before the command, not the cwd after it (spec 013)
  const now = existsSync(file) ? readFileSync(file, 'utf8') : null;
  if (now === snap.featureJson) return;
  if (snap.featureJson === null) rmSync(file, { force: true });
  else {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, snap.featureJson);
  }
  const held = snap.holder.replace(/^specs\//, '');
  console.log(JSON.stringify({
    decision: 'block',
    reason: `the command changed the active feature of a checkout held by ${held}; it was restored. Start another feature with feature.mjs new, or ask the owner to release ${held}`,
  }));
}

/** git pre-commit: in a held checkout, staged changes to another feature's spec folder are refused (FR-016). */
async function stagedCheck() {
  const { holder, validGrant } = await lib('feature-state.mjs');
  const { decide } = await lib('feature-guard.mjs');
  const { git, toplevel } = await lib('feature-git.mjs');
  const root = toplevel(process.cwd());
  const paths = git(root, ['diff', '--cached', '--name-only', '-z', '--no-renames']).split('\0').filter(Boolean);
  const nonce = process.env.FORK_FEATURE_GRANT;
  const grant = nonce ? validGrant(await stateDir(root), nonce, { checkout: root }) : null;
  const refusals = [];
  if (grant) {
    for (const relPath of paths.filter(p => !grant.paths.includes(p))) {
      refusals.push({ relPath, reason: `not in the grant for this tool commit (${grant.tool})` });
    }
  }
  const held = holder(root);
  const folders = await existingFolders(root);
  const landed = await landedSpecs(root, paths);
  for (const relPath of grant ? [] : paths) {
    if (relPath === '.specify/feature.json') continue;
    const d = decide({ relPath, holder: held, folders, landed });
    if (!d.allowed) refusals.push({ relPath, ...d });
  }
  if (refusals.length === 0) return;
  const lines = refusals.map(r => `  ${r.relPath}: ${r.reason}`);
  // A landed spec's message names two routes that need no bypass, so it is not suggested (spec 016, FR-011).
  if (!refusals.every(r => r.landed)) lines.push('Bypass deliberately with git commit --no-verify.');
  console.error(['feature-guard: commit refused (spec 010, parallel sessions)', ...lines].join('\n'));
  process.exitCode = 1;
}

async function stateDir(root) {
  return (await lib('feature-git.mjs')).featureStateDir(root);
}

const BY_HAND = 'fix the guard or run it by hand: node .fork/ci/bin/feature-guard.mjs --hook';

/** FR-015: any failure denies the agent's write. */
async function hookGuarded() {
  try {
    await hook();
  } catch (e) {
    console.log(denyJson(`feature-guard failed: ${e.message}. The write was refused; ${BY_HAND}`));
  }
}

/** FR-015, FR-025: a shell pre-hook that fails denies the command (U218). */
async function bashPreGuarded() {
  try {
    await bashPre();
  } catch (e) {
    console.log(denyJson(`feature-guard failed: ${e.message}. The command was refused; fix the guard or run it by hand: node .fork/ci/bin/feature-guard.mjs --bash-pre`));
  }
}

/** FR-015: a shell post-hook that fails can't undo the command, so it says it could not check (U219). */
async function bashPostGuarded() {
  try {
    await bashPost();
  } catch (e) {
    console.log(JSON.stringify({
      decision: 'block',
      reason: `feature-guard failed: ${e.message}. It could not check whether the command changed the active feature; run node .fork/ci/bin/feature.mjs where, and fix the guard or run it by hand: node .fork/ci/bin/feature-guard.mjs --bash-post`,
    }));
  }
}

if (process.argv[2] === '--hook') await hookGuarded();
if (process.argv[2] === '--bash-pre') await bashPreGuarded();
if (process.argv[2] === '--bash-post') await bashPostGuarded();
if (process.argv[2] === '--staged') {
  try {
    await stagedCheck();
  } catch (e) {
    console.error(`feature-guard failed: ${e.message.split('\n')[0]}; the commit was refused (run node .fork/ci/bin/feature-guard.mjs --staged by hand)`);
    process.exitCode = 1;
  }
}
