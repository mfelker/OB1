// The parallel-sessions guard's decision table (spec 010, contracts/guard.md "File mode").
// Pure: the caller supplies the holder, the target path and the folders that exist.

const ACTIVE = '.specify/feature.json';
const name = dir => dir.replace(/^specs\//, '');

/**
 * Decide one agent write. `relPath` is repo-relative (null outside any checkout), `holder` the
 * session's active feature dir or null, `newActive` the feature_directory a write of
 * .specify/feature.json would leave (null when it removes it), `folders` the spec folder names
 * that already exist. Returns { allowed: true } or { allowed: false, reason }.
 */
export function decide({ relPath, holder, newActive, folders }) {
  if (holder && relPath === ACTIVE && newActive !== holder) {
    const held = name(holder);
    if (!newActive) return { allowed: false, reason: `this checkout is held by ${held}; only the owner can release it` };
    return {
      allowed: false,
      reason: `this checkout is held by ${held}; to work on ${name(newActive)}, ask the owner to release ${held}, then run feature.mjs set ${name(newActive)}`,
    };
  }
  const folder = /^specs\/([^/]+)\//.exec(relPath ?? '')?.[1];
  if (holder && folder && folder !== name(holder)) {
    const held = name(holder);
    if (!folders.has(folder)) {
      return { allowed: false, reason: `starting a new feature in a checkout held by ${held}; run feature.mjs new <name> --lane fork|upstream|staged` };
    }
    return {
      allowed: false,
      reason: `specs/${folder} belongs to feature ${folder}; this session is held by ${held}; work on ${folder} from its own worktree`,
    };
  }
  return { allowed: true };
}
