#!/usr/bin/env node
// Spec 010 parallel-sessions guard CLI (contracts/guard.md). Modes: --hook (agent file writes),
// --bash-pre / --bash-post (agent shell commands), --staged (git pre-commit). Fails closed.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const lib = async name => import(new URL(`../lib/${name}`, import.meta.url));

const denyJson = reason =>
  JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } });

/** Spec folder names that exist on main or in the checkout. */
function existingFolders(root) {
  const onMain = execFileSync('git', ['-C', root, 'ls-tree', '--name-only', 'main', 'specs/'], { encoding: 'utf8' })
    .split('\n').filter(Boolean).map(p => p.replace(/^specs\//, ''));
  const local = existsSync(join(root, 'specs')) ? readdirSync(join(root, 'specs')) : [];
  return new Set([...onMain, ...local]);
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
  const d = decide({ relPath, holder: holder(root), newActive, folders: existingFolders(root) });
  if (!d.allowed) console.log(denyJson(d.reason));
}

/** PreToolUse on Bash: owner-only commands are denied everywhere (FR-025). */
async function bashPre() {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const { ownerOnlyCommand, writesActiveFeature } = await lib('feature-shell.mjs');
  const owner = ownerOnlyCommand(input.tool_input?.command ?? '');
  if (owner) return console.log(denyJson(`only the owner may run feature.mjs ${owner}; ask the owner to run it in their own terminal`));
  const { holder, writeSnapshot, activePath } = await lib('feature-state.mjs');
  const root = execFileSync('git', ['-C', input.cwd, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const held = holder(root);
  if (held && writesActiveFeature(input.tool_input?.command ?? '')) {
    const name = held.replace(/^specs\//, '');
    return console.log(denyJson(`this checkout is held by ${name}; a shell command may not change .specify/feature.json. For a new feature run feature.mjs new; to switch, ask the owner to release ${name}, then run feature.mjs set <id>`));
  }
  const file = activePath(root);
  writeSnapshot(await stateDir(root), {
    sessionId: input.session_id, toolUseId: input.tool_use_id, checkout: root, holder: held,
    featureJson: existsSync(file) ? readFileSync(file, 'utf8') : null,
  });
}

/** PostToolUse on Bash: undo a change of a held checkout's active feature (FR-011, research R3). */
async function bashPost() {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const { activePath, findSnapshot } = await lib('feature-state.mjs');
  const root = execFileSync('git', ['-C', input.cwd, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const snap = findSnapshot(await stateDir(root), { sessionId: input.session_id, toolUseId: input.tool_use_id });
  if (!snap) {
    return console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse',
      additionalContext: 'feature-guard could not check whether this command changed the active feature (no snapshot from before it); run node .fork/ci/bin/feature.mjs where' } }));
  }
  if (!snap.holder) return;
  const file = activePath(root);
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
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const paths = execFileSync('git', ['diff', '--cached', '--name-only', '-z', '--no-renames'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  const nonce = process.env.FORK_FEATURE_GRANT;
  const grant = nonce ? validGrant(await stateDir(root), nonce, { checkout: root }) : null;
  const lines = [];
  if (grant) {
    for (const relPath of paths.filter(p => !grant.paths.includes(p))) lines.push(`  ${relPath}: not in the grant for this tool commit (${grant.tool})`);
  }
  const held = holder(root);
  const folders = existingFolders(root);
  for (const relPath of grant ? [] : paths) {
    if (relPath === '.specify/feature.json') continue;
    const d = decide({ relPath, holder: held, folders });
    if (!d.allowed) lines.push(`  ${relPath}: ${d.reason}`);
  }
  if (lines.length === 0) return;
  console.error(['feature-guard: commit refused (spec 010, parallel sessions)', ...lines, 'Bypass deliberately with git commit --no-verify.'].join('\n'));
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

if (process.argv[2] === '--hook') await hookGuarded();
if (process.argv[2] === '--bash-pre') await bashPre();
if (process.argv[2] === '--bash-post') await bashPost();
if (process.argv[2] === '--staged') {
  try {
    await stagedCheck();
  } catch (e) {
    console.error(`feature-guard failed: ${e.message.split('\n')[0]}; the commit was refused (run node .fork/ci/bin/feature-guard.mjs --staged by hand)`);
    process.exitCode = 1;
  }
}
