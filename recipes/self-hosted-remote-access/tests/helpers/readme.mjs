/** Reads parts of this recipe's README for the tests that pin what it must tell the owner. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/** The README section under the `## ` heading that starts with `title`, heading included. */
export function readmeSection(title) {
  const readme = readFileSync(new URL("../../README.md", import.meta.url), "utf8");
  const start = readme.indexOf(`\n## ${title}`);
  assert.notEqual(start, -1, `README has no "## ${title}" section`);
  const end = readme.indexOf("\n## ", start + 1);
  return readme.slice(start + 1, end === -1 ? undefined : end);
}
