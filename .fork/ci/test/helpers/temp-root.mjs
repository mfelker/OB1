// One temp folder per test process, removed when the process exits (spec 010 re-audit T139 Finding 15).
// Import it before anything makes a temp folder: os.tmpdir() reads TMPDIR on every call, and child processes
// (feature.mjs, run-folder's venv, git) inherit it, so every fixture of the process lands inside and goes with it.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

if (!process.env.FORK_CI_TEMP_ROOT) {
  const root = mkdtempSync(join(tmpdir(), 'fork-ci-run-'));
  process.env.FORK_CI_TEMP_ROOT = root;
  process.env.TMPDIR = root;
  process.on('exit', () => {
    try {
      rmSync(root, { recursive: true, force: true });
    } catch {
      // A fixture left unwritable; the folder stays, and the next run is unaffected.
    }
  });
}
