# Research: the TDD loop ticks a verified characterization task

## R1: Edit the installed copies, or add a fork override?

- **Decision**: edit the installed copies in place, each amended paragraph wrapped in a
  `<!-- fork: baseline tick (spec 014) -->` … `<!-- /fork -->` marker, and pin the result with a fork test.
- **Rationale**: `.specify/templates/overrides/` is read by template resolution
  (`resolve_template.py`), which serves templates such as the loop playbook and rubric. Commands are not resolved
  through it: the agent reads the installed command file directly (`.claude/skills/speckit-tdd-run/SKILL.md`).
  The only overridable file in reach is the playbook, and a fork section there would contradict the command's
  explicit sentence "never tick one whose behavior is … `BASELINE`"; an agent reading both gets two rules. The
  marker makes the amendment findable, and the test goes red if a reinstall or upgrade of the extension drops it,
  which is the same protection the override header's `base_sha256` gives the templates.
- **Alternatives considered**: (a) playbook override section: rejected, conflicting instructions as above;
  (b) a separate fork skill wrapping the command: rejected, a second entry point the hooks (`before_implement`
  runs `speckit.tdd.run`) would not call; (c) a fork script that ticks `BASELINE` tasks after the loop:
  rejected, more moving parts than two paragraphs, and it would tick without knowing whether a mutant was killed.
- **Policy note**: `.specify/extensions/.markdownlint-cli2.jsonc` described the vendored extensions as "never
  edited". This is the first in-place amendment, so its comment now says "not edited except in delimited
  `<!-- fork: … -->` blocks that a `.fork/ci` test pins" (T009). An upgrade of spec-kit-tdd must re-apply the
  blocks; `tdd-run-baseline.test.mjs` goes red until it does.

## R2: How many copies, and how do they relate?

- **Decision**: two physical copies, kept identical in the amended text:
  `.specify/extensions/tdd/commands/speckit.tdd.run.md` (source, uses `__SPECKIT_COMMAND_*__` placeholders and a
  one-line front matter) and `.specify/extensions/tdd/.specify-dev/agent-commands/claude/speckit-tdd-run/SKILL.md`
  (rendered: full front matter, placeholders replaced by `/speckit-*` names). The project skill
  `.claude/skills/speckit-tdd-run/SKILL.md` is a git symlink to the rendered copy, so it is the third path the
  task named but not a third copy.
- **Rationale**: `diff` of the two shows differences only in front matter and placeholder lines; neither the
  Phase 1 characterization bullet nor the Phase 6 tick rule contains a placeholder.
- **Check**: the extension registry (`.specify/extensions/.registry`) hashes only `extension.yml`
  (`manifest_hash` equals its sha256); no file hashes the commands, so the edit breaks no install check.

## R3: What counts as a "recorded killed mutant"?

- **Decision**: the behavior's cycle-log entry records the deliberate mutant (what was changed in the code the
  test pins), the test's failure output under it, and the exact restore. Phase 1's characterization bullet now
  tells the agent to record these; Phase 6 ticks only when they are recorded.
- **Rationale**: matches the evidence standard of the rubric override's fork rule "first-run pass with a
  recorded mutant" (spec 010 T069), which `/speckit-tdd-verify` already grades and replays.

## R4: Scope

- **Decision**: agent-instruction text only. No change to the test-list states, the playbook, the verify
  command, or `land`. A pre-014 `BASELINE` task without a recorded mutant is not ticked retroactively.
