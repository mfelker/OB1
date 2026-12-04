---
feature: 015-retrieval-benchmark
verdict: PASS_WITH_GAPS # owner closure 2026-12-04 after remediation T062–T070 (code 496e8a1f, 219 tests, every finding's mutant killed), NOT an independent re-audit; the T051 audit below read FAIL at d1aa57fb
closed_by: owner # cap-audit-rounds: one round, findings fixed and proven, no second audit (see "Owner rulings" at the end)
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1 rubric
verified_at: d1aa57fb # code branch contrib/mfelker/retrieval-benchmark (spec branch at ae214188)
behaviors: 161 # automated rows: A1–A18, U1–U2, U4–U146 less U3 (unused), U99 and U113 (dropped); plus 9 live rows L1–L9
proven: 115
likely: 32 # 30 by the fork first-run-mutant rule, 2 by ordering (A3, U1)
test_after: 0
no_test: 0
not_applicable: 14 # BASELINE characterization: A1, A2, U4–U15
weakened_existing_tests: 0
high_smells: 2 # U119 conditional assertion; U123/U133 re-implemented expectation
criteria_total: 24 # US1.1–3, US2.1–10, US3.1–5, SC-001–SC-006
criteria_covered: 18 # by automated tests through the real entry point; 6 are live-only (owner ruling)
mutation_score: 92 # 46/50 deliberate mutants killed; sample of 8 changed files, no mutation tool (profile mutation: null)
mutants_survived: 4 # 2 inside DONE behaviors (HIGH), 1 MED, 1 near-equivalent (LOW)
suite: 163 passed, 3 subtests passed, 0 failed, 6.3s (uv + pytest, Python 3.15.2)
---

# TDD Verification: Retrieval benchmark (spec 015)

**Verdict: FAIL.** Two deliberate mutants survive inside `DONE` behaviors: `cleanup` reports success when one row is left (U71), and `scan`, the SC-005 credential gate, stops searching subfolders (U78–U85). Either one alone is a `FAIL` condition under the rubric.

The rest of the discipline is strong. All 161 automated behaviors have a test. None is `TEST_AFTER` or `NO_TEST`, and no existing test was weakened. I replayed 14 recorded reds from git history, and every one fails for its recorded reason. I replayed 7 recorded first-run mutants, and every one was killed.

The audit also found three more HIGH items:

- **Two HIGH smells.** U119 has a conditional assertion. U123 and U133 rebuild their expected lines with the code's own format rule.
- **A false claim in the #529 draft.** The cycle log and the owner-approved draft both say Danny's `rank <= 5` → `rank < 5` mutant "still passes all 12 tests". It does not: `test_returned_order_overrides_scores_and_keeps_cutoff` kills it. This must be corrected before T055 posts the reply upstream.

The fixes are small and local: four test additions or tightenings and two text corrections. No harness code is implicated beyond what the new tests pin.

Audit independence: this audit ran from a fresh context that did not write the tests or the code. A separate fresh-context subagent did the smell pass. I opened every line it cited before including it, downgraded two of its HIGH items, and dropped one item as mis-attributed (see the Findings notes).

## Lane and evidence rules applied

- `plan.md` **Lane** is "upstream-bound feature", not "staged upstream PR", so the staged-PR (S1–S4) rules do not apply. The base `PROVEN`/`LIKELY` history criteria apply. History was read with `git -C <code worktree> log upstream/main..HEAD` (161 commits, merge base `238df6ce`).
- The fork rule "a first-run pass whose red is a recorded mutant → `LIKELY`" was applied. The audit replayed 7 of these 30 mutants on a scratch copy, and all 7 were killed (see Mutation results).
- The history is not squashed: one commit per behavior, with test and source together or the test alone.

## Test-first evidence

| Behaviors | Class | Evidence |
| --------- | ----- | -------- |
| A1, A2, U4–U15 (14) | NOT_APPLICABLE | BASELINE characterization of the frozen scorer. Each has a recorded killed mutant on a copy of `score.py` (cycle-log "US1" section). Audit replays: U5 (`start=0`) killed `5 != 6`, U13 (`> RANK_LIMIT + 1`) killed `InvalidInput not raised`. |
| A3, U1 (2) | LIKELY | A red was recorded (`FileNotFoundError` for `BENCHMARK.md` and `verify_mapping.py`) and replayed by the audit: the test from `a9ec82ba` on the tree at `36d959d3` gives 3 failed with exactly those errors. History shows the test committed after the rename/extract commits (`a633f179`, `0742f94b`), as T004–T006 require pure import commits. The literal rubric ordering for `PROVEN` is not met; see Finding 15. |
| U2, U19, U20, U31, U35, U37, U45, U51, U54, U55, U56, U57, U59, U63, U64, U75, U76, U83, U84, U98, U103, U104, U105, U108, U111, U115, U124, U127, U132, U135 (30) | LIKELY | First-run pass. Each has a recorded deliberate mutant with failure output and restore (fork rule). Replayed and killed by the audit: U57, U63, U64 (stronger mutant), U75, U103, U111, U124. |
| A4–A16 (13) | PROVEN | Committed as skipped todos in `3238b808` before any source existed. The red (`RUN_TODO=1` → 13 × `NotImplementedError: live_run.main`) was replayed by the audit at `3238b808`: 13 failed. Each flip commit removes only the skip marker. |
| A17, A18 (2) | PROVEN | Red recorded, test and green in the same commit (`57ce9ad7`, `d1aa57fb`). Replayed with the test from the commit on the parent's tree: A17 gives `FileNotFoundError …/results/v1-cloud/observations.json`, A18 gives `{'Recall@5': 'pending live run'} != …`. |
| U16–U18, U21–U30, U32–U34, U36, U38–U44, U46–U50, U52, U53, U58, U60–U62, U65–U74, U77–U82, U85–U97, U100–U102, U106, U107, U109, U110, U112, U114, U116–U123, U125, U126, U128–U131, U133, U134, U136–U146 (100) | PROVEN | Red recorded per cycle, and the test is in the same commit as its source change. Audit replays (test from the commit, code from its parent), all failing for the recorded reason: U41, U60, U65, U85, U89, U119, U140, U142, U143 (`a90b18a5`), U144 (`c1920761`), U146. |

Disclosed deviations, checked and accepted:

- U88's implementation was applied once before its red, then reverted to record the red.
- U60's recorded red used a different test body than the committed one. The audit replay shows the committed test fails at its parent with `TransportError: connection refused`.
- U143 and U144 were built test-first without ids, then renamed in `f2ca8378`, a names-only diff.
- Stream O amended U70's fixture into U71's commit (`5a5ecc00`).

**Existing tests weakened: none.** Every removal of an existing test line in the range was checked:

- The U70 fixture went from `counts=(19, 0)` to `(0,)` in `5a5ecc00`. The old first value was unreachable once `cleanup` counts only after the delete, so this is a correction, not a loosening.
- The others are import-line edits, a docstring and unused-import cleanup (`8306c602`), the two id renames (`f2ca8378`), and the 13 planned skip-marker removals.
- No threshold, filter or exclusion was added.

**tasks.md against the list:** every behavioral task is ticked `[X]`, and every behavior it covers is `DONE` or `BASELINE`. The unticked tasks are T051 (this audit) and T053–T057 (landing). No mismatch.

## Findings

Ordered by severity. "Prove" names the check that shows the fix is done.

| # | Severity | Finding | Evidence |
| - | -------- | ------- | -------- |
| 1 | HIGH | **Surviving mutant in DONE behavior U71 (FR-013).** `ops.cleanup` with `if remaining != 0:` mutated to `if remaining > 1:` passes U70, U71 and the whole suite (163 passed). A cleanup that leaves exactly one row reports success. U71 checks only a count of 25 (`counts=(25, 6)`; the 6 is never read). | `harness/ops.py:23`; `tests/test_ops.py:61-67` |
| 2 | HIGH | **Surviving mutant in DONE behaviors U78–U85 and A16 (SC-005, FR-012).** `ops.scan` with `rglob("*")` mutated to `glob("*")` passes all nine scan tests, A16 and the whole suite. The contract says scan "searches every file under DIR" (`contracts/cli.md:61`). No test puts a credential in a nested file: U84's `nested/b.json` is clean, so a non-recursive scan still returns `[]`. This matters because `scan` is the SC-005 gate, and the evidence tree (`evidence/cloud/`, `evidence/selfhosted/`) is nested. | `harness/ops.py:57`; `tests/test_ops.py` U78–U85 |
| 3 | HIGH | **False claim in the cycle log and in the approved #529 draft.** Both say `rank <= 5` → `rank < 5` in `score.py` "still passes all 12 tests". Audit replay on a scratch copy: `test_score.py::test_returned_order_overrides_scores_and_keeps_cutoff` fails (`1 failed, 11 passed`), because its swap of ranks 5 and 6 (`test_score.py:52-53`) needs support at rank 5 to count. A2 fails too. The narrower log statement, that the mutant survives `test_frozen_reference_and_sample_report` alone, is true. The conclusion "the inclusive edge of the @5 cutoff is unpinned by the frozen suite" is false, and the draft would publish it to Danny. This is an evidence claim the files contradict, which the rubric ranks above most smells. | `tdd/cycle-log.md:84`; `evidence/issue-529-draft.md:28` |
| 4 | HIGH | **Conditional logic in the test (U119).** The test loops over whatever `observations.json["cases"]` holds and branches on `c-exact`. If the harness dropped the error case, or wrote `cases: []`, U119 would still pass. U117 catches a short list, but U119 does not on its own. **Instead:** assert `[c["case_id"] for c in cases]` equals the questions order, then compare the whole list to one literal expected list. | `tests/test_pipeline.py:604-609` |
| 5 | HIGH | **Re-implemented expectation (U123, U133).** The expected headline lines are built with the code's own rule, `"%s: %g/%d" % (name, numerator, denominator)` (`harness/pipeline.py:211`), from the harness's own `report.json`. A format rule that is wrong in both places goes unseen. **Instead:** literal lines. With the default fakes these are `recall_at_5: 5.5/7`, `recall_at_10: 7/7`, `insufficient_evidence_accuracy: 2/3` and `decision_accuracy: 9/10`, as the T035 driver run recorded. | `tests/test_pipeline.py:690-691`; `tests/test_cli.py:165-166` |
| 6 | MED | **Surviving mutant: missing credentials for `cleanup` and `wipe`.** With the `cleanup` row of `needed` emptied, U131, U134, U140 and the whole suite still pass. U131 loops over the five variables for `run` only. A missing `SUPABASE_URL` on `cleanup` or `wipe` would end in a traceback, not the contract's one-line exit 1 (`contracts/cli.md:3`, credentials table). Graded MED rather than HIGH because U131's trace (R11) reads as `run`'s preflight. | `live_run.py:84-85`; `tests/test_cli.py:123-133` |
| 7 | MED | **Weak and non-deterministic needle (U123).** `"384" in text` searches all of `provenance.md`, which holds two SHA-256 digests over `uuid4` IDs (`tests/helpers/fake_brain.py:75`). In about 3% of runs a digest contains "384", and the check passes even if the dimensions are missing. (The subagent rated this HIGH. It is downgraded because a wrong implementation fails about 97% of runs.) **Instead:** assert the exact line `- embedding model: … (384 dimensions)`, or use counter IDs in the fake. | `tests/test_pipeline.py:687,692-693` |
| 8 | MED | **Dead assertion (U83).** The `capsys` check that no secret reaches stdout or stderr cannot fail, because `ops.scan` never prints (printing is in `live_run.py:95-96`). Line 191 (`hits == […]`) is a real check, and U134 covers the CLI output. (The subagent rated this HIGH. It is downgraded because the decisive assertion is sound.) **Instead:** drop the capsys part, or drive `live_run.main(["scan", …])` and assert the exact stdout. | `tests/test_ops.py:186-194` |
| 9 | MED | **Real sockets and sleeps (U16–U20).** A loopback `HTTPServer` with a server-side `time.sleep(1.0)` against a 0.2 s timeout takes about 3.0 s of the 6.3 s suite. `closed_port_url()` has a small port-reuse race. Deterministic in practice. | `tests/test_http.py:16-41,58-63,71-86` |
| 10 | MED | **Bypassed test utility.** `FakeRest` is a hand-rolled stand-in for `RestClient`, with pop-based counts, while `tests/helpers/fake_brain.py` with `fake_transport.py` is the folder's helper (test_rest.py uses it). | `tests/test_ops.py:12-34` |
| 11 | MED | **Latent empty loop (U129).** The `for call in …router.calls` assertions would assert nothing on an empty list. Today `run() == 0` implies 10 calls. **Instead:** assert `len(...) == 10` first. | `tests/test_cli.py:89-92` |
| 12 | MED | **Implementation coupled (U115, U122).** These tests monkeypatch `pathlib.Path.write_text` to observe write order and write counts. A switch to `open()` turns them red with no behavior change. Accept and document the coupling, or observe through file state. | `tests/test_pipeline.py:564-579,654-676` |
| 13 | MED | **Eager tests and scenario loops.** Many tests run several scenarios in a `for` loop instead of `pytest.mark.parametrize` (test_results.py already parametrizes), so the first failure hides the rest. Each loop asserts every iteration over a fixed non-empty list, so none is the HIGH conditional smell. Locations: test_mcp.py:104; test_settings.py:50,65; test_consumer.py:162; test_pipeline.py:122,168,369,417,744,754,765; test_cli.py:71,99,124,144,171-207; test_ops.py:125-135; test_http.py:77-86. | as listed |
| 14 | MED | **Magic values and single-digit substring checks.** `counts=(25, 6)` (the 6 is never read); `"5" in output` (U73); `"3" in …` (U91, A5). **Instead:** assert the exact "holds N thought(s)" phrase. | `tests/test_ops.py:64,96`; `tests/test_pipeline.py:208`; `tests/test_acceptance.py:136` |
| 15 | MED | **A3 and U1 test-first ordering is not visible in history.** The tests were committed after the import's rename and extract commits, by T004–T006's design. The red is recorded and the audit replayed it. Classified `LIKELY`, not `TEST_AFTER`, because the history cannot show an uncommitted test and the replayed red can only occur before those commits. **Owner ruling requested** on this reading of the rubric. | `a633f179`, `0742f94b` → `a9ec82ba` |
| 16 | LOW | **Near-equivalent surviving mutant.** With the JWT test in `RestClient._send` changed from `== 3` to `>= 2` dot-parts, U34 and U35 pass: only a no-dot key and a three-part key are tested. Real Supabase keys are either `sb_secret_…` (no dots) or three-part JWTs, so the effect is negligible. | `harness/rest.py:21` |
| 17 | LOW | **Duplicated setup.** `Harness` (test_acceptance.py:30-83) and `Cli` (test_cli.py:17-58) are near copies. The drop-last-character store transform is repeated in six places. `rejecting_scorer` is defined twice (test_pipeline.py:638,723). | as listed |
| 18 | LOW | **Style.** No module docstring in test_settings.py and test_ops.py, unlike their siblings. Unused imports at test_rest.py:6,9 and test_mcp.py:8,11. U129's name says "merged", while its row covers only the default. | as listed |
| 19 | LOW | **Weak outer-loop reds.** All 13 A4–A16 reds are the same stub error (`NotImplementedError: live_run.main`), which proves the scenario reached the entry point but not that its assertions discriminate. It is mitigated by U-level reds for every rule and by the integrator's head-copy mutants. Recorded, no action needed. | `tdd/cycle-log.md:55-59` |

Not carried over from the smell subagent: it flagged U49 and U51 (`test_consumer.py:68,87`) as coupled to `json.dumps(..., ensure_ascii=False)`. That exact encoding is the specified behavior (U49 row, research R5), so it is not a smell.

No findings for: assertion-free, tautological, doubled subject, over-mocked collaborators, self-approving snapshot, empty or skipped tests, framework under test. The fakes stand in for the server side, and the real `McpClient`, `RestClient`, `Consumer`, `pipeline` and `live_run.main` run over them. The real `verify_mapping.py` and `score.py` run as child processes. No secret is in any test or fixture: `tests/helpers/env.py` holds labelled placeholders.

## Mutation results

There is no mutation tool (profile `mutation: null`), so deliberate mutants were used. Each was applied to a scratch copy of the folder at `/private/tmp/claude-501/s/060150647706/scratchpad/audit/rb`, one at a time, with the exact old text asserted to occur once. The behavior's test was run with `uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider -x -k "<ids>"`, and the whole suite was run for every survivor. Each file's SHA-256 was asserted equal after restore. Afterwards, `diff -r` of the copy against the worktree was empty, and the copy's suite gave 163 passed.

**Scope:** `harness/{pipeline,consumer,rest,mcp,settings,ops}.py` and `live_run.py`, 50 mutants. Not sampled: `harness/http.py` (covered by the U18–U20 recorded mutants) and `harness/types.py` (dataclasses). **Score: 46/50 killed (92%)** on this sample. This is not exhaustive.

| Mutant | Behavior | Survived | Judgment |
| ------ | -------- | -------- | -------- |
| `pipeline.py` `held > 0` → `held > 3` | U91, A5 | No | Killed: capture calls sent |
| `pipeline.py` repeated-ID check → `if False` | U110, A9 | No | Killed |
| `pipeline.py` unknown-ID check → `if False` | U109, A8 | No | Killed: `KeyError` |
| `pipeline.py` `observed_rankings` → `synthetic_contract` | U118, A4 | No | Killed: scorer rejects |
| `pipeline.py` `capture_sha256` hashes `stored-rows.json` | U118, A12 | No | Killed |
| `pipeline.py` observations `threshold` 0.5 → 0.6 | U117 | No | Killed |
| `pipeline.py` non-exact-label stop → `if False` | U114, A11 | No | Killed |
| `pipeline.py` observation results reversed | U119, U108 | No | Killed |
| `pipeline.py` evidence sorted instead of returned order | U107 | No | Killed |
| `pipeline.py` error cases sent to the consumer | U102, A6 | No | Killed |
| `pipeline.py` `_returned_ids` non-list → `[]` | U136 | No | Killed |
| `pipeline.py` `_guard` transport stop with `rows_loaded=False` | U138 | No | Killed |
| `pipeline.py` `verified.returncode != 0` → `< 0` | U97, A15 | No | Killed |
| `pipeline.py` `scored.returncode != 0` → `< 0` | U121 | No | Killed |
| `pipeline.py` wipe hint condition inverted | U125, A15 | No | Killed |
| `pipeline.py` drop `-I` from the `verify_mapping.py` child | U96 | No | Killed |
| `pipeline.py` corpus loaded in reverse | U93 | No | Killed |
| `pipeline.py` extra `limit` in search arguments | U100, A4 | No | Killed |
| `pipeline.py` measured dimensions → constant 1536 | U122 | No | Killed |
| `pipeline.py` OpenRouter key check removed from preflight | U88, U90 | No | Killed |
| `pipeline.py` required-tools check → only `search` | U89 | No | Killed |
| `pipeline.py` `verified_map_sha256` blanked in `capture.json` | U101 | No | Killed |
| `consumer.py` `check_key` stops only on `>= 500` | U48 | No | Killed |
| `consumer.py` `ensure_ascii=True` | U49 | No | Killed |
| `consumer.py` settings not merged | U50, U129 | No | Killed |
| `consumer.py` provider dropped | U57 | No | Killed |
| `consumer.py` transport message replaced | U60 | No | Killed |
| `rest.py` `delete_ids` drops the last ID | U41, U69, A13 | No | Killed |
| `rest.py` `identifier` returns the full host | U32 | No | Killed |
| `rest.py` `_message` returns the whole body | U44 | No | Killed |
| `rest.py` `delete_all` filter → `id=is.null` | U43, A14 | No | Killed |
| `rest.py:21` JWT test `== 3` → `>= 2` | U34, U35 | **Yes** | Near-equivalent for real key shapes (Finding 16) |
| `rest.py` embedding read without `limit=1` | U39, U40 | No | Killed |
| `mcp.py` `x-brain-key` header removed | U21 | No | Killed |
| `mcp.py` `isError` ignored | U27, A6 | No | Killed |
| `mcp.py` always read as SSE | U23 | No | Killed |
| `settings.py` mode mask `0o077` → `0o070` | U65 | No | Killed (604 case) |
| `settings.py` `fullmatch` → `match` | U67 | No | Killed |
| `ops.py:23` cleanup `remaining != 0` → `> 1` | U71 (DONE) | **Yes** | **HIGH, Finding 1** |
| `ops.py` wipe post-count check → `if False` | U77, A14 | No | Killed |
| `ops.py` JWT shape alternative broken | U82 | No | Killed |
| `ops.py:57` `rglob` → `glob` | U78–U85, A16 (DONE) | **Yes** | **HIGH, Finding 2** |
| `ops.py` wipe compares `.strip()`ped values | U76 | No | Killed |
| `live_run.py:84` `cleanup` needs no variables | U131 | **Yes** | MED, Finding 6 |
| `live_run.py` scan exits 0 on hits | U134, A16 | No | Killed |
| `live_run.py` default timeout 60 → 30 | U130 | No | Killed |
| `live_run.py` wipe prompt not flushed | U146 | No | Killed |
| `live_run.py` `validate_revision` skipped | U141 | No | Killed |
| `live_run.py` `mcp_host` = full MCP URL (could carry `?key=`) | A16, U134 | No | Killed |
| `pipeline.py` MCP key written into `run.json` | A16 | No | Killed |

Replays of recorded first-run mutants (fork rule), all killed: U63 (precedence swap), U75 (`if False`), U103 (`break` after an error case), U111 (`>= 10`), U57 (served model from the request), U124 (`delete_all` on a stop after loading), and U64 with a stronger mutant than the log's (refuse mode 600 too). U64's recorded mutant (`raise ValueError` before `open`) was weak, so a stronger one was used.

Baseline replays on `score.py` (copy only): U5 and U13 killed. `rank <= 5` → `rank < 5` was **killed** by Danny's `test_returned_order_overrides_scores_and_keeps_cutoff` and by A2 (Finding 3).

Coverage: not available (profile `coverage: null`).

## Traceability

| Criterion | Tests | End to end (real entry point) |
| --------- | ----- | ----------------------------- |
| US1.1 | A1, U4 | Yes: `score.py` CLI as a child process |
| US1.2 | A2, U4–U15 | Yes: pytest on `test_score.py` as a child process |
| US1.3 | A3, U1, U2; L1 (git history) | Yes (byte pins); the commit-shape half is live (L1) |
| US2.1 | A4, U93, U100, U117–U120 | Yes: `live_run.main` over fakes, real `verify_mapping.py` and `score.py` |
| US2.2 | A5, U91 | Yes |
| US2.3 | A6, U102, U103 | Yes |
| US2.4 | A7, U104, U51 | Yes |
| US2.5 | A8, A9, A10, U109–U112 | Yes |
| US2.6 | A11, U114, U54–U56 | Yes |
| US2.7 | A12, U116, U118, U122, U123 | Yes |
| US2.8 | A13, U69–U72 | Yes, but see Finding 1 (one-row-left boundary) |
| US2.9 | A14, U73–U77 | Yes |
| US2.10 | A15, U124, U125 | Yes |
| US3.1 | L2 | **Live only, owner ruling**: `evidence/cloud/run-v1/report.json` (7/7, 7/7, 3/3), `evidence/cloud/README.md` |
| US3.2 | A17; L3 | Yes for digests (A17). The self-hosted run itself is live: `evidence/selfhosted/run-v1/` (audit re-hash: both digests match) |
| US3.3 | L4 | **Live only, owner ruling**: `evidence/issue-529-draft.md` exists and is unposted, but it carries the false claim of Finding 3 |
| US3.4 | L5 | **Live only, owner ruling**: `evidence/comparison.md` "Every difference, named" item 1 (`c-exact`, `insufficient_evidence`) |
| US3.5 | A18, A17; L6 | Yes. Audit: `diff -r` of `evidence/*/run-v1` against `results/v1-*` is empty for both |
| SC-001 | A1, A2 | Yes |
| SC-002 | L2, L5 | **Live only, owner ruling**: `evidence/cloud/run-v1/`, `evidence/comparison.md` (audit re-score inputs: recall@5 7/7, recall@10 7/7, abstentions 3/3, decisions 9/10) |
| SC-003 | L3 | **Live only, owner ruling**: `evidence/selfhosted/run-v1/` (19-row `verified-map.json`, scorer-accepted `report.json`), `evidence/selfhosted/README.md` |
| SC-004 | A4, U120, U133 (offline half) | Offline half yes. **Live half, owner ruling**: `evidence/cloud/run-v1/run.json` and `evidence/selfhosted/run-v1/run.json` (one `run` each, `status: complete`) |
| SC-005 | A16, U78–U85, U134 (offline half) | Offline half yes, weakened by Finding 2 (no nested-file case). **Live half, owner ruling**: `evidence/gates/README.md` (T049), `evidence/{cloud,selfhosted}/README.md`. Audit shape-only scan, no credentials set: `results/` is clean; `evidence/` hits only `evidence/adapter-check/README.md:18` and `evidence/gates/README.md:11`, which name the key prefixes as documentation text. No credential value. |
| SC-006 | L8 | **Live only, owner ruling**: `evidence/gates/README.md` (T050 fork-ci strict run). The 163-test suite runs fully offline here (fakes only). |

Untested criteria: none among the 18 automatable ones. Six criteria are live-only (US3.1, US3.3, US3.4, SC-002, SC-003, SC-006), plus the live halves of SC-004 and SC-005. They are named above for an **owner ruling**. They are not counted as failed. Their evidence files exist, and the audit re-hashed and re-diffed what could be checked offline.

Tests tracing to nothing: none. U143 and U144 were added with traces (FR-004 data-model `load.json`; FR-011 cli.md). U3 is unused, and U99 and U113 are documented as dropped.

## What was not audited

- **The live runs.** L2–L7 were not re-run (no credentials). L1's commit shape was spot-checked only: the `36d959d3` message carries the ZIP SHA-256 and Danny's `Co-authored-by` trailer, and `a633f179` is a 100% rename. The ZIP itself was not re-downloaded.
- **L8 and L9.** Fork-CI strict mode and the Python 3.10 floor were not re-run. The evidence is the cycle log (T034, T050) and `evidence/gates/README.md`.
- **Mutation scope.** 50 hand-picked mutants on 7 files, not a tool run. `harness/http.py` and `harness/types.py` were not mutated by the audit. Danny's `score.py` was mutated only for 3 baseline replays.
- **Danny's frozen files.** `test_score.py`, `score.py`, `verify_mapping.py` and the fixtures were not graded for smells. They are a frozen import (FR-002), and A3, U1 and U2 pin their bytes, which pass.
- **Coverage.** No tool is configured.
- **Performance.** There is no criterion. The suite takes 6.3 s, about half of it test_http.py's real sockets (Finding 9).
- **Docs.** `README.md` and `metadata.json` are docs-only (gated by T046–T048, not audited here). Only the results-table figures are tested (A18).

## Remediation tasks

Proposed for `tasks.md` as **Phase 8: TDD remediation**. They are not appended there, because this audit was scoped to write only this file. The owner or integrator copies them in. **The feature is not done until T062–T066 are cleared**, and T064 must land before T055 posts the #529 reply. T067–T069 are MED and may be done in the same pass. T070 collects the remaining MED/LOW items for an owner decision under the cap-audit-rounds rule. Every proof command runs from `F` (`recipes/retrieval-benchmark/`), and every mutant goes on a scratch copy, never in `W`.

- [ ] T062 [Finding 1, HIGH] Pin cleanup's one-row boundary (`F/harness/ops.py:23`, `F/tests/test_ops.py:61-67`). Add a U71 case, or a new row, where the count after the delete is exactly 1, and assert `Stop` naming `wipe`. Remove the unread `6` from `counts=(25, 6)`. Prove: on a scratch copy, `if remaining != 0:` → `if remaining > 1:` fails `-k "test_U71_"`; then the suite gives 163+ passed.
- [ ] T063 [Finding 2, HIGH] Pin scan recursion (`F/harness/ops.py:57`, `F/tests/test_ops.py` U78–U82). Add a test with a credential value in `sub/dir/leak.json` that `scan` must report. Prove: on a scratch copy, `rglob("*")` → `glob("*")` fails the new test.
- [ ] T064 [Finding 3, HIGH] Correct the `@5` edge claim. Append a correction entry to `S/specs/015-retrieval-benchmark/tdd/cycle-log.md` (append-only; it amends line 84). The mutant survives `test_frozen_reference_and_sample_report` alone, but `test_returned_order_overrides_scores_and_keeps_cutoff` (`test_score.py:52-53`) kills it. Rewrite or remove item 2 of `S/specs/015-retrieval-benchmark/evidence/issue-529-draft.md:28`, and get the owner's approval of the new wording again before T055. Prove: on a scratch copy, `rank <= 5` → `rank < 5`, then `uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider test_score.py` → `1 failed, 11 passed`.
- [ ] T065 [Finding 4, HIGH] Make U119 assert unconditionally (`F/tests/test_pipeline.py:604-609`). Assert the case-id list equals the questions order, then compare the whole `cases` list to one expected list with no `if`. Prove: on a scratch copy, filtering error cases out of `observations["cases"]` in `harness/pipeline.py` fails `-k "test_U119_"`.
- [ ] T066 [Finding 5, HIGH] Use literal headline lines in U123 and U133 (`F/tests/test_pipeline.py:690-691`, `F/tests/test_cli.py:165-166`). Prove: `grep -n '%g/%d' tests/` is empty, both tests assert `recall_at_5: 5.5/7` (and the other three lines) literally, and `-k "test_U123_ or test_U133_"` passes.
- [ ] T067 [Finding 6, MED] Extend U131 (`F/tests/test_cli.py:123-133`) to `cleanup` and `wipe` with `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` unset: exit 1, one stderr line naming the variable, no request. Prove: on a scratch copy, emptying the `cleanup` row at `live_run.py:84` fails `-k "test_U131_"`.
- [ ] T068 [Finding 7, MED] Make U123's dimensions check exact (`F/tests/test_pipeline.py:687,692-693`). Assert the line `- embedding model: <model> (384 dimensions)`, and optionally use counter-based IDs in `F/tests/helpers/fake_brain.py:75`. Prove: on a scratch copy, removing the dimensions from `_provenance_md` fails `-k "test_U123_"` on every run (run it 20 times).
- [ ] T069 [Finding 8, MED] Remove U83's dead `capsys` assertion (`F/tests/test_ops.py:186-194`), or move the check to `live_run.main(["scan", …])` with exact stdout. Prove: `-k "test_U83_"` passes, and a scratch mutant printing matched text in `live_run.py:95-96` fails the CLI-level check.
- [ ] T070 [Findings 9–14, 16–18, MED/LOW, owner may defer] Optional test hygiene, no behavior change:
  - test_http.py: release the slow handler with a `threading.Event`, and set `poll_interval`.
  - Replace `FakeRest` with the `fake_brain` helper.
  - Guard the U129 loops with a length assertion.
  - Parametrize the scenario loops.
  - Exact phrases instead of single-digit `in` checks.
  - Factor out `Harness`/`Cli` and the repeated transforms.
  - Remove the unused imports.
  - Add a two-part-key case for `rest.py:21`.

  Prove: `uv run -q --no-project --with pytest python -B -m pytest -q -p no:cacheprovider` stays green, with the same or a higher count.

## Owner rulings (2026-12-04, after remediation)

- **Audit closure:** the owner closes the T051 audit without a second round (cap-audit-rounds rule). Findings 1–8 were fixed in T062–T069 (code `05251041`), each proven by a mutant on a scratch copy (`tdd/cycle-log.md`, "Remediation cycles"). This closure also accepts the `LIKELY` reading of A3 and U1 (Finding 15) and the live-only criteria on their evidence files.
- **T070:** to be done now, not deferred.
- **Cloud project ref in `results/v1-cloud/`:** publish as recorded.
