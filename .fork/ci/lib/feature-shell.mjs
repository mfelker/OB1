// Shell command classification for the parallel-sessions guard (spec 010, research R4). Pure.

/** The first owner-only feature.mjs subcommand a shell command runs, or null (FR-025). Every call in the command is checked. */
export function ownerOnlyCommand(command) {
  // m[2]: the subcommand's own arguments, up to the first shell separator or comment.
  for (const m of command.matchAll(/feature\.mjs['"]?\s+(release|land|abandon|backfill-status)\b([^;&|\n)#]*)/g)) {
    if (m[1] === 'backfill-status' && /\s--dry-run\b/.test(m[2])) continue;
    return m[1];
  }
  return null;
}

// A path ending in .specify/feature.json, as a shell word or inside quoted code.
const ACTIVE = String.raw`(?:^|[\s'"=/])\.specify/feature\.json`;
const NAMES_ACTIVE = new RegExp(ACTIVE);
const WRITE_FORMS = [
  new RegExp(String.raw`>>?\s*['"]?[^\s'"]*?${ACTIVE}`), // redirection into it
  /(?:^|[\s|;&(])(?:tee|cp|mv|rm|ln|truncate)\s/, // file tools
  /(?:^|[\s|;&(])(?:sed|perl)\s+(?:-\w*\s+)*-\w*i/, // in-place edit
  /(?:^|[\s|;&(])(?:python3?\s+-c|node\s+(?:-e|--eval)|deno\s+eval)\s/, // inline code
];

/** True when a shell command visibly writes a .specify/feature.json (research R4, FR-011). */
export function writesActiveFeature(command) {
  return NAMES_ACTIVE.test(command) && WRITE_FORMS.some(form => form.test(command));
}
