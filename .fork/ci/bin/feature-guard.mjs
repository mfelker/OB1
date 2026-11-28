#!/usr/bin/env node
// Spec 010 parallel-sessions guard CLI (contracts/guard.md). Modes: --hook (agent file writes),
// --bash-pre / --bash-post (agent shell commands), --staged (git pre-commit). Fails closed.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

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

async function hook() {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const { repoRelative } = await lib('principle-v-paths.mjs');
  const { holder } = await lib('feature-state.mjs');
  const { decide } = await lib('feature-guard.mjs');
  const { root, relPath } = repoRelative(input.tool_input?.file_path ?? input.tool_input?.notebook_path, input.cwd);
  if (relPath === null) return;
  const d = decide({ relPath, holder: holder(root), folders: existingFolders(root) });
  if (!d.allowed) console.log(denyJson(d.reason));
}

if (process.argv[2] === '--hook') await hook();
