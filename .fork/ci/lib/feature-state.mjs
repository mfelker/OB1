// File state for spec 010 (data-model.md): the active feature, reservation records, commit
// grants and shell snapshots. Every function takes the directory it works in explicitly.
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { checkLane } from './feature-model.mjs';

/** The checkout's active-feature file. */
export const activePath = root => join(root, '.specify', 'feature.json');

/**
 * The session's holder: SPECIFY_FEATURE_DIRECTORY when set, else the checkout's
 * .specify/feature.json `feature_directory`, else null (data-model.md Active feature).
 */
export function holder(root, env = process.env) {
  if (env.SPECIFY_FEATURE_DIRECTORY) return env.SPECIFY_FEATURE_DIRECTORY;
  const file = activePath(root);
  if (!existsSync(file)) return null;
  let dir;
  try {
    dir = JSON.parse(readFileSync(file, 'utf8')).feature_directory;
  } catch (e) {
    throw new Error(`.specify/feature.json is not valid JSON: ${e.message}`);
  }
  if (typeof dir !== 'string' || dir === '') throw new Error('.specify/feature.json is not valid: feature_directory must be a non-empty string');
  return dir;
}

/** Make `dir` the checkout's active feature. */
export function setActive(root, dir) {
  const file = activePath(root);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify({ feature_directory: dir }, null, 2)}\n`);
}

/** Remove the checkout's active feature (release). */
export function clearActive(root) {
  rmSync(activePath(root), { force: true });
}

export const reservationPath = specDir => join(specDir, 'reservation.json');

/** Write a feature's reservation record (data-model.md Reservation record). */
export function writeReservation(specDir, record) {
  mkdirSync(specDir, { recursive: true });
  writeFileSync(reservationPath(specDir), `${JSON.stringify(record, null, 2)}\n`);
}

/** Read and validate a feature's reservation record; throws when it is invalid. */
export function readReservation(specDir) {
  const record = JSON.parse(readFileSync(reservationPath(specDir), 'utf8'));
  const problem = checkLane(record.lane, record.pr);
  if (problem) throw new Error(`reservation.json is not valid: ${problem} (${specDir})`);
  return record;
}

const grantPath = (stateDir, nonce) => join(stateDir, 'grants', `${nonce}.json`);

/** Write a single-use commit grant under `stateDir`; returns its nonce (data-model.md Commit grant, research R6). */
export function createGrant(stateDir, { checkout, paths, tool, now = Date.now(), ttlMs = 60_000 }) {
  const nonce = randomUUID();
  mkdirSync(join(stateDir, 'grants'), { recursive: true });
  writeFileSync(grantPath(stateDir, nonce), JSON.stringify({ checkout, paths, tool, expires: new Date(now + ttlMs).toISOString() }));
  return nonce;
}

/** The grant `nonce` when it exists, has not expired and was issued for `checkout`; else null. */
export function validGrant(stateDir, nonce, { checkout, now = Date.now() }) {
  const file = grantPath(stateDir, nonce);
  if (!existsSync(file)) return null;
  const grant = JSON.parse(readFileSync(file, 'utf8'));
  if (now > Date.parse(grant.expires) || grant.checkout !== checkout) return null;
  return grant;
}

/** Delete a grant after its commit (grants are single-use). */
export function consumeGrant(stateDir, nonce) {
  rmSync(grantPath(stateDir, nonce), { force: true });
}

const snapshotDir = (stateDir, sessionId) => join(stateDir, 'snapshots', sessionId);

/** Record the checkout's active feature before an agent shell command (data-model.md Shell snapshot, research R3). */
export function writeSnapshot(stateDir, { sessionId, toolUseId, checkout, holder: held, featureJson, now = Date.now() }) {
  const dir = snapshotDir(stateDir, sessionId);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${toolUseId}.json`), JSON.stringify({ checkout, holder: held, featureJson, at: new Date(now).toISOString() }));
}

/** The snapshot for this tool call, else the newest one of the same session, else null. */
export function findSnapshot(stateDir, { sessionId, toolUseId }) {
  const dir = snapshotDir(stateDir, sessionId);
  if (!existsSync(dir)) return null;
  const exact = join(dir, `${toolUseId}.json`);
  if (existsSync(exact)) return JSON.parse(readFileSync(exact, 'utf8'));
  const all = readdirSync(dir).map(f => JSON.parse(readFileSync(join(dir, f), 'utf8')));
  return all.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0] ?? null; // an emptied session folder is kept (T114)
}

const SNAPSHOT_TTL_MS = 24 * 60 * 60_000;

/** Remove snapshots older than 24 hours, keeping younger ones. */
export function pruneSnapshots(stateDir, now = Date.now()) {
  const root = join(stateDir, 'snapshots');
  if (!existsSync(root)) return;
  // Other sessions prune and write here at the same time (T114): a file may vanish or be half written, and a
  // session folder is never removed, since its writer may be about to put a file in it.
  for (const session of readdirSync(root)) {
    const dir = join(root, session);
    let files;
    try {
      files = readdirSync(dir);
    } catch {
      continue;
    }
    for (const file of files) {
      let at;
      try {
        ({ at } = JSON.parse(readFileSync(join(dir, file), 'utf8')));
      } catch {
        continue;
      }
      if (now - Date.parse(at) > SNAPSHOT_TTL_MS) rmSync(join(dir, file), { force: true });
    }
  }
}

/** Delete the snapshot of one tool call; --bash-post calls this once it has checked (data-model Shell snapshot). */
export function deleteSnapshot(stateDir, { sessionId, toolUseId }) {
  rmSync(join(snapshotDir(stateDir, sessionId), `${toolUseId}.json`), { force: true });
}
