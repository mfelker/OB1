/**
 * readme.test.mjs: unit tests U88-U91, what the README must tell the owner (FR-011, FR-012, FR-013,
 * FR-020). They pin the statements a safe setup depends on, not the wording around them.
 *
 * Run: node --test tests/readme.test.mjs   (from recipes/self-hosted-remote-access/)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readmeSection } from "./helpers/readme.mjs";

/** The numbered steps of the Steps section, in order, each with its indented lines. */
const steps = () => readmeSection("Steps").split(/^(?=\d+\. )/m).slice(1);

/** The index of the one step whose bold title contains `title`. */
function stepIndex(title) {
  const found = steps().flatMap((s, i) => (s.split("\n")[0].includes(title) ? [i] : []));
  assert.equal(found.length, 1, `one step titled "${title}"`);
  return found[0];
}

test("U88 the README has the owner run the check before adding the connector, and again after any change", () => {
  const check = stepIndex("Run the check from outside");
  assert.ok(check < stepIndex("Add the connector in Claude"), "the check step comes first");
  assert.match(steps()[check], /before you tell Claude about the address/);
  assert.match(steps()[check], /Continue only when it ends with `RESULT pass`/);
  assert.match(readmeSection("Run the Outside-In Check"), /\*\*Run it again after any change\*\* to the tunnel, the stack or the gateway's version/);
});

test("U89 the connector step gives the address and Bearer key, says a saved key can't be edited, and keeps approval on for saves", () => {
  const step = steps()[stepIndex("Add the connector in Claude")];
  assert.match(step, /URL: the public HTTPS address/);
  assert.match(step, /`Authorization: Bearer <public key>`/);
  assert.match(step, /can't edit a saved key\. To change the key or the address later, remove the connector and add it again/);
  assert.match(step, /Keep Claude's approval prompt on for `capture_thought`/);
});

/** The bold titles of a list of risks, without their closing punctuation. */
const riskTitles = (text) => [...text.matchAll(/^- \*\*(.+?)[.,]?\*\*/gm)].map((m) => m[1]);

test("U90 the README repeats every accepted risk of the server and adds the tunnel's own", () => {
  const risks = readmeSection("Accepted Risks");
  const server = readFileSync(new URL("../../../integrations/self-hosted-llm-mcp/README.md", import.meta.url), "utf8");
  const serverRisks = riskTitles(server.split("\n### Accepted risks\n")[1].split("\n### ")[0]);
  assert.equal(serverRisks.length, 8, serverRisks.join("; "));
  // "Some tunnels can read the traffic" is answered per profile by "What each operator can see".
  const repeated = serverRisks.filter((t) => t !== "Some tunnels can read the traffic");
  const tunnel = ["What each operator can see", "The address is public and will be scanned", "Funnel is in beta"];
  assert.deepEqual(riskTitles(risks), [...repeated, ...tunnel]);
  assert.match(risks, /With Funnel, Tailscale's relay forwards the encrypted connection without decrypting it/);
  assert.match(risks, /With Cloudflare Tunnel, Cloudflare ends TLS and can read the key and your thoughts/);
  assert.match(risks, /published in the public Certificate Transparency logs/);
  assert.match(risks, /`TS_HOSTNAME` must not reveal anything about you/);
});

test("U91 the README states as untested that a tailnet device gets the tailnet address and that funnel can target a tag", () => {
  const untested = readmeSection("Accepted Risks").split("**Untested in this version.**")[1] ?? "";
  assert.match(untested, /^- That a device in your tailnet resolves the Funnel address to its tailnet address\./m);
  assert.match(untested, /^- That the `funnel` node attribute can target a tag/m);
});
