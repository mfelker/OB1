// Shell command classification for the parallel-sessions guard (spec 010, research R4). Pure.

/** The owner-only feature.mjs subcommand a shell command runs, or null (FR-025). */
export function ownerOnlyCommand(command) {
  const m = /feature\.mjs['"]?\s+(release|land|abandon|backfill-status)\b/.exec(command);
  if (!m) return null;
  if (m[1] === 'backfill-status' && /\s--dry-run\b/.test(command)) return null;
  return m[1];
}

/** True when a shell command visibly writes a .specify/feature.json (research R4, FR-011). */
const ACTIVE = String.raw`(?:^|[\s'"=/])\.specify/feature\.json`;

const WRITE_TOOLS = /(?:^|[\s|;&(])(?:tee|cp|mv|rm|ln|truncate)\s/;
const INLINE_CODE = /(?:^|[\s|;&(])(?:python3?\s+-c|node\s+(?:-e|--eval)|deno\s+eval)\s/;
const IN_PLACE = /(?:^|[\s|;&(])(?:sed|perl)\s+(?:-\w*\s+)*-\w*i/;

export function writesActiveFeature(command) {
  if (!new RegExp(ACTIVE).test(command)) return false;
  return new RegExp(`>>?\\s*['"]?[^\\s'"]*?${ACTIVE}`).test(command) || WRITE_TOOLS.test(command) || IN_PLACE.test(command) || INLINE_CODE.test(command);
}
