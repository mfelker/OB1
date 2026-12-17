# Research: Public access key for the self-hosted MCP server

**Date**: 2026-12-17 UTC. R2, R3 and R4 were measured on the pinned stack (`self-hosted/v0.8.5`: `envoyproxy/envoy:v1.39.6`, `supabase/edge-runtime:v1.79.2`), gateway and functions containers only, on loopback, with a throwaway probe function. The stack was removed afterwards.

## R1. Where the public address lives

- **Decision**: `<function URL>/public`, in the same function.
- **Rationale**: the function already routes `/setup-check` below its URL, a sub-path can be mounted by any tunnel, and it needs no second deployment.
- **Alternatives considered**: a second function (two deployments to keep in step, and `../` still reaches the first one through the gateway); recognising tunnel traffic by a header (each tunnel uses its own, and callers can forge it); one address with stricter rules (drops the `?key=` support of #533).

## R2. Which paths reach the function

| Requested, below the function's URL | What the function sees |
|---|---|
| `/public`, `/public/` | unchanged |
| `//public`, `/%70ublic`, `/x/../public` | `/public` |
| `/public//` | `/public/` |
| `/PUBLIC`, `/public;a=b`, `/public/setup-check` | unchanged |
| `/public/..` | the original address |
| `/public/../setup-check`, `/public/%2e%2e/setup-check` | `/setup-check` |
| `/public%2f`, `/public/..%2fsetup-check`, `/public%00` | refused by the gateway, 400 |

- **Decision**: classify by path segments, as FR-023 says, on the path the function receives. Decode a segment until it stops changing; a segment that can't be decoded is compared as it is.
- **Rationale**: the gateway undoes most disguises, but Supabase Cloud or another gateway may not.
- **Consequence**: a tunnel that forwards `/public/../` unchanged gives access to the original address. The server can't detect it. FR-020 to FR-022 protect that address, and the recipe's outside-in check must try it.
- **Limit**: a function deployed under the name `public` would have every path treated as public or a look-alike. It fails closed. The README says not to use that name.

## R3. Refusing before the body

25 tries per row; the body was sent as fast as the machine allowed.

| Request | Result |
|---|---|
| Refused without reading, 1 MB, stated length | 25 × 401 |
| Same, unstated length | 24 × 401, 1 × 503 |
| Refused without reading, 50 MB, stated | 25 × 401 |
| Same, unstated | 23 × 401, 2 × 503 |
| Read to 256 KiB, then cancel, 1 MB, stated and unstated | 50 × 413 |
| Same, 50 MB, stated | 25 × 413 |
| Same, 50 MB, unstated | 23 × 413, 2 × 503 |
| Read on to 8 MB before replying, 50 MB, unstated | 14 × 413, 11 × 503 |

A refused 50 MB upload moved 2 to 3 MB at full speed, and 65 KB at 2 MB/s. With the rest of the body withheld, the 401 came within 0.01 s once 70 KB had arrived. With 40 KB or less there was no reply in 12 s. The functions container behaves the same without the gateway.

- **Decision**: decide on the key from the headers alone. With a right key, use a stated length above the limit to refuse at once; otherwise count bytes while reading, and cancel on the first chunk past the limit.
- **Rationale**: cancelling was as reliable as any other way and takes in the least.
- **Accepted**: the occasional platform 503 (VP-009), and a stalled caller holding a connection with under 64 KB. Both cost little, and neither reaches the function's work.

## R4. Headers

- Two `Authorization` headers arrive joined, as `Bearer a,Bearer b`. A comma-joined value is never a right key, so duplicates are refused without special code. A test pins that.
- The scheme's case and extra spaces arrive as sent, with the outer spaces trimmed. The parser accepts any case and one or more spaces.
- The gateway adds no CORS headers to a function's replies, so leaving them off at the public address is enough for FR-015.

## R5. The 401

- **Decision**: status 401, `WWW-Authenticate: Bearer` with no parameters, and the body `{"error":"Unauthorized: missing or invalid authentication."}` at both addresses.
- **Rationale**: it is the exact challenge that worked with Claude on 2026-12-17, and the body the setup check already uses. Parameters such as `error="invalid_token"` would differ between a missing and a wrong key, which FR-010 rules out.
- **Alternatives considered**: #513's challenge, which names a realm, an error and `x-brain-key`. It is untested with Claude and names a header that doesn't work at the public address.

## R6. Comparing keys

- **Decision**: hash both values with SHA-256 and compare all 32 bytes without stopping early. An unset or blank configured key never matches.
- **Rationale**: the same approach as #513. It reveals neither the length nor how much matched, and uses only what the runtime has.
- **Alternatives considered**: comparing directly after a length check (#551 to #553), which reveals the length.

## R7. Seeing every tool call for the log

The server library answers an unknown tool, or a known tool with bad arguments, without running any tool code. In a local trial, watching the replies as they leave caught all of them, including a batch of two calls in one request, and gave each call's success or failure.

- **Decision**: take the tool names from the request, the outcome from the matching reply, and the saved thought's ID from the capture tool.
- **Saved ID rule**: log the ID whenever the thought is, or may be, in the brain. That includes a capture that failed after storing. Leave it out when the thought was removed again or never stored.

## R8. Keeping keys out of replies

The tools already blank out four secret settings in their replies (`lib/tools.ts`). The public key joins that list. This wasn't in the spec's discussion and is needed for SC-005.

## R9. The setting's name

- **Decision**: `MCP_PUBLIC_ACCESS_KEY`, next to the existing `MCP_ACCESS_KEY`.
- **Consequence**: the spec 006 stack passes a fixed list of settings to the function, so the recipe has to add this one. That is the recipe spec's job. The live check here uses a local override.
