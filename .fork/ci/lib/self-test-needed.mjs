// Does this change touch fork-ci itself? (research R13; FR-003 skips fork-only paths for
// contribution testing, so fork-ci's own tests need this separate trigger.)
// Spec 003 (U36): the TDD drift and docs tests live in fork-ci's suite, so the files they
// check also trigger it. Spec 005 (U30): the Principle V wiring (hook scripts, agent settings) too.
const PREFIXES = ['.fork/ci/', '.specify/templates/overrides/', '.specify/extensions/tdd/', '.fork/githooks/', '.claude/skills/speckit-specify/'];
// Spec 017: mutate-docs.test.mjs reads the TDD profile.
// Spec 010: feature-docs.test.mjs reads the plan and tasks templates.
const EXACT = new Set(['.github/workflows/fork-ci.yml', '.specify/memory/constitution.md', '.specify/memory/tdd-profile.md', '.fork/README.md', '.claude/settings.json',
  '.specify/templates/plan-template.md', '.specify/templates/tasks-template.md']);

export function selfTestNeeded(paths) {
  return paths.some(p => PREFIXES.some(pre => p.startsWith(pre)) || EXACT.has(p));
}
