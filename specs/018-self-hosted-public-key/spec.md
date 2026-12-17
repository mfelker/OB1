# Feature Specification: Public access key for the self-hosted MCP server

**Feature Branch**: `contrib/mfelker/self-hosted-public-key`

**Created**: 2026-12-16

**Status**: Landed 2026-12-17 via fork PR #47

**Input**: User description: "Spec 1, the server change: Open Brain's self-hosted MCP server accepts a separate public key as `Authorization: Bearer`, for search and save only. Bad keys get a real 401, and oversized requests are refused. This is what the Claude iOS app needs to reach a self-hosted brain through a tunnel that can be swapped at any time. The tunnel recipe is a separate spec."

## Lane & Contribution Target *(mandatory)*

| Field | Value |
|-------|-------|
| **Lane** | upstream-bound feature |
| **Branch** | `contrib/mfelker/self-hosted-public-key` |
| **Base** | `upstream/main` once upstream #533 merges. Until then, stacked on `contrib/mfelker/self-hosted-llm`, because the folder this changes exists upstream only in #533. The branch is brought onto `upstream/main` before the upstream PR so its diff is the one integration folder (the route spec 006 uses) |
| **Category** | integrations |
| **Contribution folder** | `integrations/self-hosted-llm-mcp/` (existing, spec 004) |
| **Upstream PR** | to be opened after upstream #533 merges, as a follow-up and never as extra commits on #533, which is already approved. Landed on the fork first through a fork PR |
| **Requires** | `integrations/self-hosted-llm-mcp/` as landed by spec 004; a deployment where the platform's own token check is off for this function (already that integration's documented setup) |

## Background

The server is one function that gives AI clients six tools over the owner's thoughts: `search`, `fetch`, `search_thoughts`, `list_thoughts` and `thought_stats` read, and `capture_thought` saves. It answers at one address today, called the **original address** here: the function's own URL. Adding `/setup-check` to that URL gives a report on the configuration, and needs the access key. If no access key is set, the server refuses everyone.

This spec adds a second address for the internet, called the **public address**.

## Clarifications

### Session 2026-12-16

- Q: What may the public key do? → A: Search and save (FR-007).
- Q1: What should a bad key at the original address get: today's HTTP 200 with a JSON-RPC error, or a 401? → A: A 401 at both addresses (FR-020). The reasoning is kept for the upstream PR in [upstream-pr-notes.md](upstream-pr-notes.md).
- Q2: Should thoughts saved through the public address be labelled? → A: No (FR-018). Nothing in a stored thought shows how it arrived; the log of Q4 does.
- Q3 (after an independent review of this spec): Should the original address be strengthened, or declared private? → A: Strengthened (FR-021, FR-022). It can't be declared private, because on Supabase Cloud that address is already on the internet. The reasoning is kept in [upstream-pr-notes.md](upstream-pr-notes.md).
- Q4: Should accepted public calls be logged? → A: Yes, without their content (FR-025). The thoughts themselves stay unlabelled (Q2).

### Session 2026-12-17 (independent security review of the test list)

- Q5: A key holder could save without a log line: a save and its cancellation in one batch, two calls with the same id in a batch, or a reply never read. Should the public address refuse batches, and should a saved thought's ID be logged when it is stored rather than read from the reply? → A: Yes to both. A JSON array body at the public address is refused, and the saved ID is logged at the moment of storing. Claude doesn't batch. (Requirement text to follow with the other review decisions.)
- Q6: Model errors name the model server's internal address, and at the public address that reaches every key holder and Anthropic. Should it be blanked out there? → A: Yes, at the public address only. The original address keeps the full message for troubleshooting.
- Q7: Near-miss paths (`/publicx`, `/public;a=b`, `/public%20`, an encoded slash) fell under the original address's rules, which a proxy that forwards by prefix would expose. Should they be look-alikes? → A: Yes. Any segment that starts with `public` after decoding and ignoring case, or that contains a decoded `/` or `\` followed by such a part, is a look-alike. Decoding stops after 5 rounds, and a segment still changing then is a look-alike, so a crafted path can't burn CPU before the key check.
- Q8: The gateway turns `/public/../?key=…` into the original address, so once public access is on the original key can be guessed from the internet. Should a short original key then block public access? → A: Yes. With a public key set, an original key under 32 characters makes public access misconfigured. Without a public key, a short original key still only gets FR-022's warning.

The requirement changes from Q5–Q8 are in FR-006, FR-016, FR-023, FR-025, FR-026 and FR-027, and the reasoning is in [upstream-pr-notes.md](upstream-pr-notes.md), decision 5.

## Verified Premises

Checked on 2026-12-16 and 2026-12-17 UTC.

- **VP-001**: Claude's custom connectors call from Anthropic's cloud, not from the phone, so the server has to be reachable on the public internet. A fixed key can be sent only as `authorization`, `x-api-key` or `x-auth-token` without approval from Anthropic (Claude connector docs).
- **VP-002**: A fixed key sent as `Authorization: Bearer` works from the Claude iOS app. A throwaway server behind Tailscale Funnel served two iPhones, one on Wi-Fi and one on cellular.
- **VP-003**: In one trial, a 401 with `WWW-Authenticate: Bearer` made Claude try twice, 4 seconds apart, then stop and report that the connector needed a sign-in. The next request after the key was accepted again succeeded. One trial is not a guarantee, and the two phones count as one data point, because every call comes from Anthropic's cloud.
- **VP-004**: The self-hosted stack's gateway (pinned `self-hosted/v0.8.5`) passes `Authorization: Bearer <key>` to the function unchanged and returns the function's 401 and `WWW-Authenticate` intact, as long as `FUNCTIONS_VERIFY_JWT` is `false`. That setting covers every function in the stack, so each one has to check its own callers. When it is `true`, the gateway stack refuses every key this server uses, including today's `x-brain-key`.
- **VP-005**: Today the server accepts only `x-brain-key` or `?key=`, compares with `===`, reads the whole request body before refusing a caller, and answers a bad key with HTTP 200 and a JSON-RPC error (`integrations/self-hosted-llm-mcp/lib/app.ts`).
- **VP-006**: Upstream issue #512 reports clients retrying without end when a bad key gets HTTP 200. Upstream PR #513 moves the core server to 401; it is open and covers only the core server. No upstream PR or issue covers this integration except #533.
- **VP-007**: The six tools can search, read and save. None edits or deletes a thought. Saving text that is already in the brain, word for word, refreshes that thought's metadata instead of adding a copy.
- **VP-008**: The pinned gateway tidies a path before the function sees it. `<function>/public/../setup-check`, also with the dots encoded, arrives as `<function>/setup-check` (plan research R2).
- **VP-009**: Behind the pinned stack, a refusal goes out once about 64 KB of a large body has arrived, and the rest is never taken in. A caller that sends less than that and then stalls gets no reply until it finishes or is timed out. When a large upload of unstated length is cut off, the platform now and then (about 1 in 25) answers with its own 503 instead of the function's 401 or 413 (research R3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Use my self-hosted brain from my phone (Priority: P1)

An owner who hosts Open Brain themselves adds it to Claude once, with a key made only for public use, and then searches it and saves to it from Claude wherever they are. Claude always comes in through the public address, even when the owner is at home, because its connectors call from Anthropic's cloud (VP-001).

**Why this priority**: Claude can't send the key in any form the server accepts today, so without this nothing else matters.

**Independent Test**: With a public key set, connect to the public address using only `Authorization: Bearer <public key>`. List the tools, save a thought, then find it by search.

**Acceptance Scenarios**:

1. **Given** a public key is set, **When** a client calls the public address with that key as a Bearer credential, **Then** it sees the same six tools as a client of the original address and each one works.
2. **Given** a thought was saved through the public address, **When** a client of the original address searches for it, **Then** it is found, because both use one brain.
3. **Given** a client uses the original address with a right `x-brain-key` or `?key=`, **When** the owner upgrades and sets nothing new, **Then** it works exactly as before.

---

### User Story 2 - Strangers get nothing (Priority: P1)

The public address is on the internet, and scanners will find it. Anyone without the public key is refused before their request is read, learns nothing about the brain, and never causes a database or model server call.

**Why this priority**: The tunnel can be swapped at any time and the default one offers no protection of its own, so the server has to hold up without help from it, even if a tunnel exposes the original address by mistake. Shipping Story 1 without this would be unsafe.

**Independent Test**: Send the public address every kind of bad request listed below and confirm each is refused with the stated status, with no call to the database or a model server.

**Acceptance Scenarios**:

1. **Given** a public key is set, **When** a request to the public address has no key, a wrong key, or a key of another length, **Then** it gets 401 with a `WWW-Authenticate: Bearer` challenge, and its body is never read.
2. **Given** a request to the public address carries the original key, in any header or in the URL, **When** it arrives, **Then** it gets 401. The original key never works there.
3. **Given** a request to the public address carries the right public key in the URL or in `x-brain-key`, **When** it arrives, **Then** it gets 401, so that a key never ends up in a logged address.
4. **Given** a request has the right public key and a body above the size limit, **When** it arrives, with or without a stated length, **Then** it gets 413, and the server stops reading at the limit.
5. **Given** a caller asks for the setup check below the public address, **When** it arrives, **Then** it gets 401 without the public key and 404 with it, and no configuration detail.
6. **Given** a tunnel exposes the original address by mistake, **When** a stranger without the original key calls it, **Then** they get 401 before their body is read, and with the right key a body above the size limit gets 413.

---

### User Story 3 - Turn public access off or change its key without touching the original key (Priority: P2)

The owner suspects the public key leaked, or just wants public access off. They change or clear one setting, and every public caller is refused while tools using the original key carry on.

**Why this priority**: A key that can't be withdrawn quickly isn't safe to publish. It needs Stories 1 and 2 first.

**Independent Test**: With both keys working, replace the public key and confirm the old one gets 401 and the original key still works. Then clear it and confirm every request to the public address gets 401.

**Acceptance Scenarios**:

1. **Given** both keys work, **When** the owner replaces the public key and applies the setting, **Then** the old public key gets 401, the new one works, and the original key is unaffected.
2. **Given** no public key is set, or it is blank, **When** any request reaches the public address, **Then** it gets 401.
3. **Given** the public key is the same as the original key, or is too short, **When** any request reaches the public address, **Then** it gets 401, and the setup check at the original address names the problem without showing either key.

4. **Given** the owner suspects a leak, **When** they read the server's log, **Then** they can see each accepted public tool call and the ID of every thought saved that way, with no thought or search text in the log.

### Edge Cases

- The `Authorization` header uses another scheme, has no value, has extra spaces, or spells `bearer` in another case: only a well-formed Bearer credential with the right key is accepted; the scheme name is not case-sensitive.
- The request carries both a right Bearer key and some other credential in the URL or `x-brain-key`: it is refused, because a key in the URL has already leaked into logs.
- A bad key and an oversized body arrive together: 401, because the key is checked first.
- A GET or DELETE arrives at the public address: 401 without the key. With the key it gets 405 with `Allow: POST`, so that a client isn't left waiting.
- The public key is sent to the original address: it doesn't work there. Each key works at one address only.
- The public address is reached with one trailing slash: it behaves the same.
- A path resembles the public address without being it: another letter case, percent-encoding, a doubled slash, or anything below it. FR-023 decides.
- Something in front of the server rewrites `<public address>/../` into the original address before the server sees it, as the pinned gateway does (VP-008): the server can't tell, so the original address's own rules are what protect it. The recipe's outside-in check looks for this.
- A request carries more than one `Authorization` value: 401.
- The model server is down during a public call: the caller gets the same tool error as at the original address, and the error contains no key and no internal address.

## Requirements *(mandatory)*

### Functional Requirements

**Public address and key**

- **FR-001**: The server MUST offer a public address, separate from the existing original address, that a tunnel can expose without exposing the original address. It is a fixed path below the function's own address, so it works behind any tunnel.
- **FR-002**: The public address MUST accept exactly one credential: the public key as `Authorization: Bearer <key>`.
- **FR-003**: The public key MUST be its own setting. With it unset or blank, the public address refuses every request. Public access is therefore off by default.
- **FR-004**: The public address MUST refuse the original key in every form, and any request with a `key` value in its URL or an `x-brain-key` header, even alongside the right public key.
- **FR-005**: The original address MUST NOT accept the public key.
- **FR-006**: The public key MUST be refused for every caller when it is the same as the original key, is shorter than 32 characters, or contains a space or a character that can't be sent in a header, and also when the original key is shorter than 32 characters (Session 2026-12-17, Q8).
- **FR-007**: The public address MUST offer exactly these tools: `search`, `fetch`, `search_thoughts`, `list_thoughts`, `thought_stats` and `capture_thought`. A tool added to the server later MUST NOT appear there unless it is deliberately added to this list.

**Refusing bad requests**

- **FR-008**: A request to the public address without the right key MUST get HTTP 401 with a `WWW-Authenticate: Bearer` challenge, whatever its method.
- **FR-009**: That refusal MUST be decided before the request body is read and before any database or model server is contacted.
- **FR-010**: The refusal MUST be the same for a missing, wrong or misconfigured key, and MUST NOT say which applied, name a setting, or repeat anything the caller sent.
- **FR-011**: Keys MUST be compared so that response time doesn't reveal how much of a guess was right, or the key's length. This applies to both keys. It is checked by review of the comparison, not by timing it.
- **FR-012**: A request body above 256 KiB at the public address MUST get HTTP 413. The limit MUST hold when the stated length is missing or false, by stopping at the limit while reading. If the platform replaces the 413, or the 401 of FR-008, with its own 5xx because the upload was cut off, the request still counts as refused, provided nothing was run or stored.
- **FR-013**: With the right key, a method other than POST at the public address MUST get HTTP 405 with `Allow: POST`.
- **FR-014**: The setup check MUST NOT be available through the public address.
- **FR-015**: The public address MUST NOT send headers that let web pages on other sites read its replies. Claude connects from a server, so it doesn't need them.

**Owner visibility**

- **FR-016**: The server MUST write one log line for each refused public request, with the time and the kind of refusal (400, 401, 404, 405 or 413). The line MUST NOT contain anything the caller sent, so its length is fixed. Limiting how many lines are kept belongs to the deployment.
- **FR-017**: The setup check at the original address MUST report whether public access is off, on, or misconfigured, and why, without showing a key. Public access being off is not a failure.
- **FR-018**: A thought saved through the public address MUST be stored exactly as one saved through the original address, with nothing added to mark where it came from (Session 2026-12-16, Q2).

**Compatibility**

- **FR-019**: At the original address, a right `x-brain-key` or `?key=`, the setup check and the tools MUST keep working with no new setting. The one new limit is FR-021.
- **FR-020**: A missing or wrong key at the original address MUST also get HTTP 401 with a `WWW-Authenticate: Bearer` challenge, decided before the body is read, replacing today's HTTP 200 with a JSON-RPC error (Session 2026-12-16, Q1). The challenge names Bearer, although this address doesn't accept it, because a 401 has to name a scheme and clients look for this one. That is deliberate.

**The original address, if it is ever exposed**

- **FR-021**: The 256 KiB limit of FR-012 MUST also apply at the original address, after the key is checked.
- **FR-022**: The setup check MUST warn when the original key is shorter than 32 characters. It is a warning, not a refusal, so an existing deployment keeps working.
- **FR-023**: Every path MUST fall under exactly one set of rules. The public address is the function's URL plus one fixed path segment, in exact spelling, with at most one trailing slash. A path that isn't the public address is a look-alike when, after the function's own segment, any segment starts with that fixed segment after decoding and ignoring letter case, or contains a decoded `/` or `\` followed by such a part. Decoding stops after 5 rounds, and a segment still changing then is a look-alike. A look-alike follows the public rules: 401 without the public key, 404 with it. Every other path follows the original address's rules (Session 2026-12-17, Q7).

**Every request**

- **FR-024**: Each request MUST be checked for its own key. No session or earlier request stands in for one.
- **FR-025**: The server MUST write one log line for each tool call accepted at the public address, with the time, the tool's name, whether it succeeded, and the ID of any thought it saved. The line MUST NOT contain a key, search text, thought text, results or any other argument (Session 2026-12-16, Q4). A call to a tool that doesn't exist is logged as unknown, without the name the caller sent. The ID of a saved thought MUST be logged when the thought is stored, so it is logged even when the reply is never produced or never read (Session 2026-12-17, Q5). A call whose reply can't be read is logged as failed.
- **FR-026**: A request body at the public address that is a JSON array (a batch) MUST get HTTP 400, after the checks of FR-008 to FR-013 and before anything runs. The original address keeps accepting batches (Session 2026-12-17, Q5).
- **FR-027**: A reply at the public address MUST NOT contain the address of a model server. The original address keeps the full message (Session 2026-12-17, Q6).

### Key Entities

- **Original key**: the access key the server already has (`MCP_ACCESS_KEY`). It works only at the original address, through `x-brain-key` or `?key=`.
- **Public key**: a second, optional key. It works only at the public address, as a Bearer credential, and can be changed or cleared on its own.
- **Public address**: the one path a tunnel should expose.

### Data & Schema Changes

- **New objects**: none
- **Touches `thoughts`?**: No. Neither its structure nor the metadata stored in it changes (FR-018).
- **RLS**: unchanged
- **Verification**: not applicable

### MCP Tool Surface

Unchanged: the six tools of spec 004, with their current annotations.

### README Contract *(mandatory for new contribution folders)*

The folder exists; its README gains:

- **Prerequisites**: none new. It states that public access needs an HTTPS tunnel or proxy that forwards only the public address.
- **Steps**: make a public key with a random generator; set it; check it with the setup check at the original address; confirm from outside that a request without the key gets 401; change or clear the key. It says to expose only the public address, that a key in the URL at the original address is a known weakness kept for clients that can't send a header, and that the owner should keep Claude's approval prompt on for saves. It shows how to read the log of public calls, and lists the accepted risks below. It warns that a Claude connector's saved key can't be edited, so a key change means removing and re-adding the connector.
- **Expected outcome**: the public address answers the public key and refuses everything else, and clients with the original key are unaffected.
- **Links**: `docs/05-tool-audit.md` stays linked.

### Testing Requirements *(mandatory)*

- **Runner**: `deno test`, with the folder's existing fakes for the database and model server. No live credentials.
- **Behaviors that MUST have tests**: every acceptance scenario and edge case above, and FR-001 to FR-027. In particular: the body is untouched on a 401; no database or model call happens on any refusal; the 413 holds for a body with no stated length; no key appears in any reply or log line; and spec 004's existing tests for the original address still pass, except those that assert the HTTP 200 refusal, which FR-020 replaces.
- **Live check before landing**: the real function behind the pinned self-hosted gateway, locally and with nothing public: right key, no key, wrong key, original key, an oversized body with the key, and an oversized body without it. The last one shows how much of it the gateway itself takes in.
- **Proof of the use case**: a real Claude connector, on the iOS app, saving and finding a thought through a tunnel. That needs the recipe, so the recipe's spec MUST include it, and the upstream PR for this spec is not opened until it has passed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Using only the public address and public key, an owner can save a thought and find it again, with no other credential.
- **SC-002**: Every kind of bad request listed in this spec is refused with its stated status, and none causes a database or model server call.
- **SC-003**: Once a changed or cleared public key has been applied, the old key works for zero requests, and clients with the original key need no change.
- **SC-004**: An owner who upgrades and changes nothing sees no difference at the original address with a right key and a request of ordinary size, and has no working public access.
- **SC-005**: No key appears in any reply or log line produced by the test suite or the live check.

## Assumptions

- The owner decided that the public key allows search and save (2026-12-16). The tunnel default is Tailscale Funnel, but nothing in this spec depends on it.
- A random key of the recommended length can't realistically be guessed, so limiting guesses isn't needed.
- The platform's gateway passes `Authorization` through as it does in the pinned version (VP-004). A gateway upgrade needs the live check again.
- Claude asks the tunnel's host for sign-in details at `/.well-known/` addresses after a 401. Those never reach this function; the recipe has to make sure they get a 404.
- 256 KiB is far above any thought or tool request, and small enough to refuse a flood cheaply.
- Upstream PR #513 doesn't need to merge first. Until it does, this integration's refusal differs from the core server's on purpose (Session 2026-12-16, Q1).
- Nothing here relies on the owner's earlier, separate Open Brain installation. Every premise comes from the fork, upstream, Claude's documentation, or the tests listed under Verified Premises.

## Accepted Risks

The owner accepts these by turning public access on. The README repeats them.

- **The public key opens the whole brain.** It reads everything the original key can and saves new thoughts. It is a separate key, not a weaker one.
- **Harm from a leak outlasts the key.** Changing the key stops new access. Anything already read stays read, and false thoughts stay in the brain, reach later AI sessions, and can't be deleted with these tools.
- **Spotting misuse depends on the logs.** They show that a call was made, not who made it or what it returned, and only for as long as the deployment keeps them.
- **A key holder can save without limit**, which loads the model server and fills the disk.
- **Anthropic holds the key and sees results.** Claude stores it and receives everything it searches or saves.
- **Some tunnels can read the traffic.** A tunnel that ends the encryption at its operator lets that operator see the key and the thoughts. The server can't tell which kind is in use, or whether the caller's side used HTTPS.
- **Claude can be steered.** Text in a conversation, or in a saved thought, can lead Claude to search or save in ways the owner didn't ask for. The server can't tell the difference.

## Out of Scope

- The tunnel itself, exposing only the public address, machine isolation, the off switch and the outside-in check: the remote access recipe (next spec, fork issue #29).
- OAuth sign-in and per-person access.
- Limiting by caller address or request rate. The function keeps no state between requests, and the caller's address depends on the tunnel, so this belongs with the recipe.
- Two public keys valid at once. A Claude connector has to be re-added on a key change anyway.
- The core server and other integrations.
