// Text helpers shared by the tests.

/** `text` with every regular-expression metacharacter escaped, to match it literally. */
export const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The text of the section whose heading line starts with `heading`, up to the
 * next heading of the same or a higher level (or the end of the file), with
 * whitespace collapsed so hard-wrapped sentences match as one line.
 */
export function section(text, heading) {
  const level = /^#+/.exec(heading)[0].length;
  const start = text.split('\n').findIndex(l => l.startsWith(heading));
  if (start < 0) return null;
  const lines = text.split('\n').slice(start);
  const next = lines.findIndex((l, i) => i > 0 && /^#+ /.test(l) && /^#+/.exec(l)[0].length <= level);
  return (next < 0 ? lines : lines.slice(0, next)).join('\n').replace(/\s+/g, ' ');
}
