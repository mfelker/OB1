# Quickstart: validate the landed-spec refusal

Prerequisites: this worktree (held by 016), Node on PATH, and `core.hooksPath` set to `.fork/githooks`. Expected texts
are in [contracts/guard-landed.md](contracts/guard-landed.md).

## Automated

1. `node .fork/ci/bin/tdd.mjs file .fork/ci/test/feature-guard.test.mjs`, then the same for
   `feature-guard.acceptance.test.mjs`, `feature-model.test.mjs` and `feature-docs.test.mjs`: all pass.
2. `node .fork/ci/bin/tdd.mjs suite`: all pass, with no existing test changed (SC-003, SC-004).

## By hand, with real specs

Run these from this worktree's root. Spec 015 has landed and spec 009 has not.

1. **Agent edit guard, landed** (changes nothing; it only asks the guard):

   ```bash
   echo "{\"tool_input\":{\"file_path\":\"$PWD/specs/015-retrieval-benchmark/tasks.md\",\"content\":\"x\"},\"cwd\":\"$PWD\"}" \
     | node .fork/ci/bin/feature-guard.mjs --hook
   ```

   Expected: a deny with the landed reason, naming both routes.

2. **Agent edit guard, not landed**: the same with `specs/009-stage-pr-513-mcp-auth-401/spec.md`. Expected: today's
   message, ending "from its own worktree".

3. **Route 2**: from the fork-`main` checkout, follow the README steps for route 2 up to the commit, with a small change
   to a landed spec. Expected: the commit succeeds without `--no-verify`. Then remove the trial worktree and branch.

4. **Route 1** (owner, own terminal): follow the README steps when there is a real change to record. Expected: the commit
   succeeds without `--no-verify`, and `node .fork/ci/bin/feature.mjs where` shows the previous feature again.
