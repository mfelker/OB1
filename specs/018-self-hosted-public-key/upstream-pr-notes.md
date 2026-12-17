# Notes for the upstream PR

Reasoning to carry into the upstream PR description. The PR is written from this file, after upstream #533 merges. Re-check the state of every linked PR and issue first.

## Decision 1: a bad key gets HTTP 401 at both addresses

**Decided by the owner**: 2026-12-16 (spec FR-020)

**What changes**: the server in #533 answers a missing or wrong key with HTTP 200 and a JSON-RPC `-32001` error. This PR replaces that with HTTP 401 and a `WWW-Authenticate: Bearer` challenge, at the original address as well as the new public one.

**Why**:

1. **Clients retry without end on a 200.** Issue #512 reports about 1.95 million function calls in about four days after a key change, because clients took the 200 for a passing fault.
2. **The MCP specification asks for a 401** when a credential is missing or invalid (2025-11-25, Authorization, Error Handling, as cited in #512).
3. **It behaved well with Claude.** In a one-off test against a throwaway server, Claude met a 401 with two tries, 4 seconds apart, then stopped and told the user to sign in again. It worked again once the key was accepted. This was one trial, and Claude's reaction to the 200 reply was not tested.
4. **One rule for both addresses** is easier to understand, document and test than two.
5. **It is cheaper to refuse.** A 401 needs no request id, so the server no longer reads a stranger's whole request body first.

**Say openly in the PR**:

- It changes a reply that was reviewed and approved in #533. That reply copied the core server, which moved from 401 to 200 in #243 to give strict clients a clearer error. #512, by the author of #243, explains why that backfired.
- Until #513 merges, this integration and the core server answer a bad key differently. The direction is the same as #513.
- Clients with a right key see no change.

**Alternative rejected**: keep the 200 at the original address until #513 merges. It would have made a smaller PR, but it keeps a known fault in an integration that has no established upstream users to protect.

## Decision 2: publicly saved thoughts are not labelled

**Decided by the owner**: 2026-12-16 (spec FR-018)

Thoughts are stored the same way whichever address they came through, so the stored metadata stays as #533 defines it. After a key leak, the log of decision 4 shows which thoughts were saved publicly, for as long as the logs are kept.

## Decision 3: the original address is strengthened too

**Decided by the owner**: 2026-12-16 (spec FR-021, FR-022), after an independent review of the spec

**What changes**: the 256 KiB body limit also applies at the original address, and the setup check warns about an original key shorter than 32 characters. Keys in the URL keep working there, as a documented weakness.

**Why**: the first draft treated the original address as private. It isn't on Supabase Cloud, where the function's URL is already on the internet, and a tunnel could expose it by mistake anywhere else.

**Measured**: the stack's own gateway rewrites `<function>/public/../setup-check` to `<function>/setup-check` before the function sees it (research R2), so a tunnel that forwards such a path unchanged reaches the original address.

**Alternative rejected**: declaring the original address private. The server can't check that, and it would be false for Cloud users.

## Decision 4: accepted public calls are logged, without content

**Decided by the owner**: 2026-12-16 (spec FR-025), after an independent review of the spec

One line per accepted tool call at the public address: time, tool, success, and the ID of any saved thought. Never a key, search text, thought text or results.

**Why**: someone with a stolen key is never refused, so a log of refusals alone would show nothing wrong. The IDs let the owner find thoughts that were planted.

**Alternative rejected**: logging refusals only. It records less about the owner's own use, but a leak could go unnoticed.

## Related upstream work to link

| Item | Relation |
|------|----------|
| #533 | Adds the integration this PR changes |
| #512, #513 | The retry problem, and the same 401 change for the core server |
| #243 | Where the HTTP 200 reply came from |
| #216, #551, #552, #553 | Constant-time key checks in other servers |
| #340 | Claude connector failures around sign-in discovery |

## Decision 5: what an independent security review of the test list changed

**Decided by the owner**: 2026-12-17 (spec Q5–Q8), after a security review of the test list before any code

- **Batches are refused at the public address (FR-026), and a saved thought's ID is logged when it is stored (FR-025).** The review found that a key holder could save without a log line: a save and its cancellation in one batch (the server library then sends no reply), two calls with the same id, or a reply the caller never reads. Claude doesn't batch, and refusing batches also stops one request from carrying thousands of calls.
- **Model server addresses are blanked out of public replies (FR-027).** Every model error named the internal address, which would reach every key holder and Anthropic.
- **Near-miss paths are look-alikes (FR-023).** `/publicx`, `/public;a=b` and an encoded slash fell under the original address's rules, which a proxy that forwards by prefix would expose. Decoding stops after 5 rounds, so a crafted path can't burn CPU before the key check.
- **A short original key blocks public access (FR-006).** The gateway turns `/public/../?key=…` into the original address, so once public access is on, the original key can be guessed from the internet. Without a public key, nothing changes for existing deployments.

## Decisions made during the build

**Recorded**: 2026-12-17 (T053). None changes a requirement; each fills a case the spec left open.

- **The public reply is read in full on the server before it is passed on.** The `public_tool_call` line is written once the reply is complete, so a client that disconnects can't suppress it. The live check confirmed this with a client cut off at 0.3 s. If the reply can't be read at all, the call is logged `ok:false` and the client gets an empty 500. The contract doesn't cover that case.
- **A public key with `MCP_ACCESS_KEY` unset is misconfigured.** An unset original key counts as shorter than 32 characters, so public access fails closed with that reason.
- **The public key equal to the original key blocks only the public address.** The original address keeps accepting its key, so an existing deployment isn't locked out by a bad new setting.
- **Unlisted tools are registered, then removed.** The MCP SDK answers `tools/list` only after a first `registerTool`, so registering only the listed tools would break an empty list.
- **Live check (T052) passed** on the pinned self-hosted stack; the evidence is in `evidence/selfhosted/README.md`. As the README says, `/public/../?key=<original>` reaches the original address there. Hence decision 5's floor on the original key's length.
