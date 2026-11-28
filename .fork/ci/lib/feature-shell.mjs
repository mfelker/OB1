// Shell command classification for the parallel-sessions guard (spec 010, research R4). Pure.

/** The owner-only feature.mjs subcommand a shell command runs, or null (FR-025). */
export function ownerOnlyCommand(command) {
  const m = /feature\.mjs['"]?\s+(release|land|abandon|backfill-status)\b/.exec(command);
  if (!m) return null;
  if (m[1] === 'backfill-status' && /\s--dry-run\b/.test(command)) return null;
  return m[1];
}
