# Implementation Plan: Public access key for the self-hosted MCP server

**Branch**: `contrib/mfelker/self-hosted-public-key` | **Date**: 2026-12-17 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/018-self-hosted-public-key/spec.md`

## Summary

The self-hosted MCP server gains a second address, `<function URL>/public`, for use through a tunnel. It accepts one credential, a separate public key sent as `Authorization: Bearer`, and offers the same six tools by name. Callers without the key get a 401 decided from the headers alone. Bodies over 256 KiB get a 413 at both addresses, a bad key gets a 401 at both, and public calls and refusals are logged without content. The server keeps no state, adds no dependency and changes nothing in the database.

The design rests on measurements against the pinned self-hosted stack ([research.md](research.md)). The most important one: the gateway turns `/public/../` into the original address before the function sees it, so that address has to withstand exposure too.

## Lane

**Lane**: upstream-bound feature
**Branch / Base**: `contrib/mfelker/self-hosted-public-key` from `upstream/main`, with `contrib/mfelker/self-hosted-llm` merged in until upstream #533 merges (the route spec 006 uses)
**Contribution folder**: `integrations/self-hosted-llm-mcp/`
**Worktree**: `/Users/mfelker/Projects/ob1/.worktrees/contrib-self-hosted-public-key` — all source paths in this plan and in tasks.md are rooted here; spec-kit commands run in the feature's spec worktree

## Technical Context

**Language/Version**: Deno (Supabase Edge Functions, TypeScript)

**Primary Dependencies**: unchanged: `hono` 4.9.2, `@hono/mcp` 0.1.1, `@modelcontextprotocol/sdk` 1.24.3, `zod` 4.1.13, `@supabase/supabase-js` 2.47.10

**Storage**: no change

**AI Gateway**: none; the owner's own model server, as in spec 004

**Testing**: `deno test` through `deno task test`, with the folder's `FakeStore` and `FakeFetch`. 253 tests pass at the branch's starting point.

**Target Platform**: Supabase Edge Functions, self-hosted (pinned `self-hosted/v0.8.5`) and Supabase Cloud

**Project Type**: integration

**Constraints**: no secrets in files; no new dependency; imports stay full `npm:` and `jsr:` specifiers, because the self-hosted runtime ignores the folder's `deno.json`; the key is checked before the body is read; nothing is kept between requests

**Scale/Scope**: one owner; Claude makes a few small requests per question; strangers may send anything

## Constitution Check

*Checked before research and again after design. No violations.*

- [x] **I. Additive-only data** — no SQL and no change to stored data (FR-018)
- [x] **II. Remote MCP only** — same Edge Function; tools keep their annotations; keys come from the environment
- [x] **III. Contribution contract** — one existing folder; README keeps its required sections and the tool-audit link; `metadata.json` gets a new version and date
- [x] **IV. Test-First** — `deno test`, tests in the folder, red-green-refactor recorded in `tdd/cycle-log.md`; the `before_implement` hook stays enabled; no live credentials
- [x] **V. Lane separation** — code only in the `contrib/` worktree, in one folder. The stacked base is brought onto `upstream/main` before the upstream PR
- [x] **VI. Security, content & licensing** — no secrets, binaries or new dependencies
- [x] **VII. Sync discipline** — the fork contained `upstream/main` when the number was reserved (`feature.mjs new` checks it)

## Project Structure

### Documentation (this feature)

```text
specs/018-self-hosted-public-key/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── public-address.md
│   ├── setup-check.md
│   └── log-lines.md
├── upstream-pr-notes.md   # reasoning for the upstream PR description
├── checklists/requirements.md
└── tasks.md               # made by /speckit-tasks
```

### Source Code

```text
integrations/self-hosted-llm-mcp/
├── README.md              # changed: public address, key, log, risks, troubleshooting
├── metadata.json          # changed: version and date
├── index.ts               # unchanged
├── lib/
│   ├── app.ts             # changed: order of checks, 401, 405, 404, 413
│   ├── access.ts          # new: address kinds, key comparison, public access state
│   ├── body_limit.ts      # new: bounded reading
│   ├── public_log.ts      # new: the two log lines
│   ├── setup_check.ts     # changed: public_access, weak_access_key
│   ├── tools.ts           # changed: named tool list, public key blanked out, saved ID reported
│   └── types.ts           # changed: shared types
└── tests/                 # one test file per new module; existing files extended
```

**Structure Decision**: the existing integration folder. Access rules, bounded reading and logging each get their own small file, so each can be tested alone and `app.ts` only orders the steps.

## Design Notes

- **Existing tests that change on purpose.** U181 to U184, U203 and U204 in `tests/app_test.ts` assert the old HTTP 200 refusal, and FR-020 replaces it. U183, U185, U188 and U189 need a check for the same reason. Setup-check tests that compare a whole report gain `public_access`. Each change names FR-020 or FR-017 in the cycle log, so a changed test is never mistaken for a weakened one.
- **Reading the request id disappears.** The old refusal read the whole body to echo a JSON-RPC id. With a 401 that code has no purpose and is removed.
- **The original address shares the new pieces**: the key comparison and the body limit. It keeps its CORS headers, `OPTIONS` reply and paths.
- **Proving the body is untouched.** Tests use a body that fails the test if anyone reads it, which a status check alone can't show.

## Risks

| Risk | Handling |
|------|----------|
| #533 changes in review before it merges | The branch is stacked on it; bring the change in and rerun the tests |
| Reviewers object to changing an approved reply | The reasoning is in [upstream-pr-notes.md](upstream-pr-notes.md), decision 1 |
| Supabase Cloud's gateway treats paths or bodies differently | Not measured. Classification doesn't rely on the gateway tidying paths. The README says which setup was checked |
| A library update changes how replies leave the server, and calls go unlogged | Versions are pinned, and tests cover a known tool, an unknown tool, bad arguments and a batch |

## Complexity Tracking

No violations.
