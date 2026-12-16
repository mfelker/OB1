# Contract: what the audit's documents must say

Wording is free unless quoted. Each row is checked by a test that reads the file.

| File | Must say |
|------|----------|
| `.specify/memory/tdd-profile.md` | `mutation:` names `node .fork/ci/bin/mutate.mjs`. The text no longer says there is no mutation tool, and `mutation` is no longer listed as a null capability. It says the tool runs the auditor's mutants and can't run SQL ones |
| Rubric override, new section `mutation tool (spec 017)` | Everything under "Rubric section" below |
| Playbook override, new section `recorded mutant with the tool (spec 017)` | When a test passes on its first run, `mutate.mjs --only <id>` can produce the recorded mutant. Copy the edit, the failure and the confirmed restore into the cycle log. It doesn't apply to the staged lane's base-red procedure |
| `speckit.tdd.verify`, both copies | Fork blocks that add `tdd/mutants.json` and `tdd/mutation-report.json` to the files an audit may write, tell Phase 4 to use the tool instead of editing code by hand, and send the auditor to the rubric section. The blocks are the same in both copies |
| `.fork/ci/README.md` | How to write a list, run it, and read the three verdicts and the exit codes |
| `.fork/README.md` | The tool in the TDD workflow, and the amended `speckit.tdd.verify` command where the extension is described |

## Rubric section

- **Choosing mutants**: aim at behaviors an acceptance criterion depends on and at security, data and failure paths. Make
  one small fault for each. Name the behavior's own tests.
- **Score**: copy `sampled K/N` from the report, with its counts, files and tool version. It can't be compared between
  features.
- **Verdict**: a sampled score is always a gap, so the verdict is at best `PASS_WITH_GAPS`.
- **Survivors**: judge each one. An equivalent mutant stays listed and counted. One inside a `DONE` behavior is still
  `HIGH`.
- **`suiteOnly` kills**: the behavior's own test missed the fault. Report it; it isn't a survivor.
- **`nonAssertion` kills**: check that the mutant was a fair fault and not simply broken code.
- **Could not run**: never count these as killed. List each with its reason.
- **Re-audit**: run the saved list first. Add mutants only for code that changed since the commit in the last report's
  `verified_at`. If nothing changed, add none. A saved mutant whose text is gone may be rewritten for the new code or
  removed, and the report says which.
- **SQL**: the tool can't run these. Follow the by-hand procedure on a throwaway copy and database, and report them
  separately.

## Unchanged

The base text of the rubric and playbook outside fork sections, the existing fork sections, and the blocks spec 014 added
to `speckit.tdd.run`.
