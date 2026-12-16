// The parallel-sessions guard's decision table (spec 010, contracts/guard.md "File mode").
// Pure: the caller supplies the holder, the target path, the folders that exist and which have landed.

const ACTIVE = '.specify/feature.json';
const name = dir => dir.replace(/^specs\//, '');

/** The spec folder name a repo-relative path is inside, or undefined. */
export const specFolder = relPath => /^specs\/([^/]+)\//.exec(relPath ?? '')?.[1];

/**
 * Decide one agent write. `relPath` is repo-relative (null outside any checkout), `holder` the
 * session's active feature dir or null, `newActive` the feature_directory a write of
 * .specify/feature.json would leave (null when it removes it), `folders` the spec folder names
 * that already exist, `landed` the names of those whose Status on main is Landed (spec 016): it only
 * words a refusal, never decides one. Returns { allowed: true } or { allowed: false, reason }, with
 * `landed: true` on the refusal of a landed spec's folder.
 */
export function decide({ relPath, holder, newActive, folders, landed = new Set() }) {
  if (holder && relPath === ACTIVE && newActive !== holder) {
    const held = name(holder);
    if (!newActive) return { allowed: false, reason: `this checkout is held by ${held}; only the owner can release it` };
    return {
      allowed: false,
      reason: `this checkout is held by ${held}; to work on ${name(newActive)}, ask the owner to release ${held}, then run feature.mjs set ${name(newActive)}`,
    };
  }
  const folder = specFolder(relPath);
  if (holder && folder && folder !== name(holder)) {
    const held = name(holder);
    if (!folders.has(folder)) {
      return { allowed: false, reason: `starting a new feature in a checkout held by ${held}; run feature.mjs new <name> --lane fork|upstream|staged` };
    }
    if (landed.has(folder)) {
      return {
        allowed: false,
        landed: true,
        reason: `specs/${folder} belongs to feature ${folder}, which has landed; this session is held by ${held}. `
          + `Two routes work: (1) the owner, in their own terminal, releases ${held}, sets ${folder}, commits, then releases ${folder} and sets ${held} again; `
          + '(2) make the change in a worktree that holds no feature, on a fork/ branch, and land it with a fork PR. '
          + 'Steps: .fork/README.md, "Change a landed spec\'s folder"',
      };
    }
    return {
      allowed: false,
      reason: `specs/${folder} belongs to feature ${folder}; this session is held by ${held}; work on ${folder} from its own worktree`,
    };
  }
  return { allowed: true };
}
