/**
 * acceptance.test.mjs: the outer loop (A1, A4-A9, A11-A16 of specs/019-self-hosted-remote-access/tdd/test-list.md).
 *
 * Each test drives the real filter and the real check through a fake TLS tunnel that forwards raw
 * paths without cleaning them (as Funnel does), to a fake gateway. This is an integration test of the
 * composed parts, not an end-to-end test through a real tunnel; the live run (FR-015) is that.
 *
 * Run: node --test tests/acceptance.test.mjs   (from recipes/self-hosted-remote-access/)
 */
import { test } from "node:test";

test.todo("A1 through a raw-path tunnel, / reaches the gateway as the public address and no other probe path reaches it");
test.todo("A4 against a correct tunnel the check exits 0, prints one line per probe and RESULT pass, with no key");
test.todo("A5 against a tunnel forwarding every path the check exits 1 and names each probe that answers through it");
test.todo("A6 traversal-forwarding tunnel fails naming each T probe; a 200 well-known path fails naming that W probe");
test.todo("A7 right key: K1 sees the six tools and K2 gets 401; wrong key: K1 fails with the public-access hint");
test.todo("A8 an address resolving to a tailnet address gives FAIL vantage, exit 1, and the tunnel receives nothing");
test.todo("A9 without a profile nothing starts, and the recipe defines only tunnel-side services on an external network");
test.todo("A11 the filter service is identical under the funnel and cloudflare profiles");
test.todo("A12 changing MCP_PUBLIC_ACCESS_KEY leaves the recipe's compose config byte-identical");
test.todo("A13 the README's Cloudflare section is marked untested, uses brain.example.com only, and ends with the check");
test.todo("A14 a tunnel leaking any single answering path or traversal makes the check fail naming exactly that probe");
test.todo("A15 no output of the check or the filter log contains the key or any 8-character part of it");
test.todo("A16 every service of both profiles and 006's functions caps its logs at 10m x 5");
