/**
 * readme.test.mjs: unit tests U88-U91 and U94-U96, what the README must tell the owner (FR-011, FR-012,
 * FR-013, FR-018, FR-019, FR-020). They pin the sentences a safe setup depends on word for word: looser
 * matches let reversed instructions through. Rewording one means updating its test.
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

/** The one line of `text` that starts with a bold title beginning with `title`. */
function paragraph(text, title) {
  const found = text.split("\n").filter((l) => l.replace(/^- /, "").startsWith(`**${title}`));
  assert.equal(found.length, 1, `one paragraph titled "${title}"`);
  return found[0];
}

test("U88 the README has the owner run the check before adding the connector, and again after any change", () => {
  const check = stepIndex("Run the check from outside");
  assert.ok(check < stepIndex("Add the connector in Claude"), "the check step comes first");
  assert.match(steps()[check], /before you tell Claude about the address/);
  assert.match(steps()[check], /Continue only when it ends with `RESULT pass`/);
  assert.match(readmeSection("Run the Outside-In Check"), /\*\*Run it again after any change\*\* to the tunnel, the stack or the gateway's version/);
  const again = paragraph(readmeSection("Run the Outside-In Check"), "Run it again");
  for (const changed of ["tunnel", "stack", "gateway"]) assert.match(again, new RegExp(`after any change.*\\b${changed}\\b`), changed);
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

/** Key claims the paragraph under each risk must make. */
const RISK_CLAIMS = {
  "The public key opens the whole brain": [/\breads everything\b/, /\b(cannot|can't) edit or delete\b/],
  "Harm from a leak outlasts the key": [/\bstops new access\b/, /\balready read stays read\b/, /\bfalse thoughts stay\b/],
  "Spotting misuse depends on the logs": [/\bnot who made it\b/, /\bonly for as long as the logs are kept\b/],
  "A key holder can save without limit": [/\bfills the disk\b/],
  "Anthropic holds the key and sees results": [/\bstores the key\b/, /\breceives everything\b/],
  "Claude can be steered": [/\bways you did not ask for\b/],
  "No limit on guesses": [/\bNeither the server nor the filter limits\b/],
  "What each operator can see": [/\bFunnel\b[^.;]*\bwithout decrypting\b/, /\bCloudflare ends TLS and can read the key\b/],
  "The address is public and will be scanned": [/\bpublished in the public Certificate Transparency logs\b/, /`TS_HOSTNAME` must not reveal\b/],
  "Funnel is in beta": [/\b443, 8443 and 10000\b/, /\blimits you can't change\b/],
};

test("U90 the README repeats every accepted risk of the server and adds the tunnel's own", () => {
  const risks = readmeSection("Accepted Risks");
  const server = readFileSync(new URL("../../../integrations/self-hosted-llm-mcp/README.md", import.meta.url), "utf8");
  const serverRisks = riskTitles(server.split("\n### Accepted risks\n")[1].split("\n### ")[0]);
  assert.equal(serverRisks.length, 8, serverRisks.join("; "));
  // "Some tunnels can read the traffic" is answered per profile by "What each operator can see".
  const repeated = serverRisks.filter((t) => t !== "Some tunnels can read the traffic");
  assert.deepEqual(riskTitles(risks), [...repeated, "What each operator can see", "The address is public and will be scanned", "Funnel is in beta"]);
  for (const [title, claims] of Object.entries(RISK_CLAIMS)) {
    for (const claim of claims) assert.match(paragraph(risks, title), claim, title);
  }
  assert.match(risks, /With Funnel, Tailscale's relay forwards the encrypted connection without decrypting it/);
  assert.match(risks, /With Cloudflare Tunnel, Cloudflare ends TLS and can read the key and your thoughts/);
  assert.match(risks, /published in the public Certificate Transparency logs/);
  assert.match(risks, /`TS_HOSTNAME` must not reveal anything about you/);
  assert.deepEqual(Object.keys(RISK_CLAIMS).sort(), riskTitles(risks).sort(), "every risk has its claims pinned");
});

/** The block under the risks: what the live run showed about Tailscale, and what no test checks. */
const SEEN_IN_ONE_LIVE_RUN = [
  "**Seen in one live run, not in an automated test.** Two premises rest on Tailscale's behaviour, not on this recipe's code. Both held in this recipe's one live run (December 2026, on one tailnet, with Tailscale 1.106.6), and no automated test checks them:",
  "",
  "- That a device in your tailnet resolves the Funnel address to its tailnet address. The check's vantage probe relies on this to refuse a run from inside the tailnet.",
  "- That the `funnel` node attribute can target a tag, as the policy in step 3 does. If Funnel doesn't come up with that policy, the tag is the first thing to check.",
];

test("U91 the README says both Tailscale premises held in one live run and that no automated test checks them", () => {
  const risks = readmeSection("Accepted Risks");
  const seen = risks.split("**Seen in one live run, not in an automated test.**")[1] ?? "";
  assert.match(seen.split("\n")[0], /\bBoth held in this recipe's one live run\b/);
  assert.match(seen.split("\n")[0], /\bno automated test checks them:$/);
  assert.match(seen, /^- That a device in your tailnet resolves the Funnel address to its tailnet address\./m);
  assert.match(seen, /^- That the `funnel` node attribute can target a tag/m);
  assert.doesNotMatch(risks, /\buntested\b/i);
  // Whole lines: a sentence added beside a pinned phrase could take the claim back.
  const block = risks.slice(risks.indexOf("**Seen in one live run")).trimEnd().split("\n");
  assert.deepEqual(block, SEEN_IN_ONE_LIVE_RUN);
});

test("U94 the README says to run the check from a machine off the tailnet and off the stack's network", () => {
  const where = paragraph(readmeSection("Run the Outside-In Check"), "Where to run it");
  assert.match(where, /\boff your tailnet\b/);
  assert.match(where, /\boff the stack's network\b/);
  assert.match(where, /Tailscale turned off/);
});

test("U95 the README says to expect requests from strangers within seconds of the certificate, not hours", () => {
  const scanned = paragraph(readmeSection("Accepted Risks"), "The address is public and will be scanned");
  assert.match(scanned, /Expect requests from strangers within seconds, not hours\./);
  assert.match(scanned, /\bthe first one arrived 3 seconds after the certificate was issued\b/);
  assert.doesNotMatch(scanned, /\bwithin hours\b/);
  // The whole paragraph: "never published" or an added "usually days" would pass the phrases above.
  assert.equal(scanned, "- **The address is public and will be scanned.** When Funnel's certificate is issued, the device's full name and your tailnet's DNS name are published in the public Certificate Transparency logs. Expect requests from strangers within seconds, not hours. In this recipe's live run, the first one arrived 3 seconds after the certificate was issued. That's why `TS_HOSTNAME` must not reveal anything about you, and why the filter refuses every path but one.");
});

/** The contents of each fenced `json` block in `text`, in order. */
const jsonBlocks = (text) => [...text.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1]);

/** Steps 3 and 4, line for line. */
const POLICY_STEP = [
  "3. **Allow Funnel for one tag.** In the Tailscale admin console:",
  "   - On the **DNS** page, turn on MagicDNS and HTTPS certificates. Funnel needs both.",
  "   - On the **Access controls** page, edit the tailnet policy file. Add a tag that only admins can assign and that alone may use Funnel. A policy that has neither section yet gets both:",
  "",
  "     ```json",
  '     "tagOwners": {',
  '       "tag:ob1-funnel": ["autogroup:admin"]',
  "     },",
  '     "nodeAttrs": [',
  '       { "target": ["tag:ob1-funnel"], "attr": ["funnel"] }',
  "     ],",
  "     ```",
  "",
  "   - If your policy already has a `tagOwners` or a `nodeAttrs` section, don't add a second one. Put the one line inside the section you have, next to its other entries. For `tagOwners`:",
  "",
  "     ```json",
  '     "tag:ob1-funnel": ["autogroup:admin"],',
  "     ```",
  "",
  "     For `nodeAttrs`:",
  "",
  "     ```json",
  '     { "target": ["tag:ob1-funnel"], "attr": ["funnel"] },',
  "     ```",
  "",
  "   - If `nodeAttrs` already gives `funnel` to `autogroup:member`, Tailscale's default, every member's own devices can use Funnel too. To keep Funnel to the tag, remove that entry unless you use Funnel from your own devices. The tag needs its own entry either way, because `autogroup:member` doesn't include tagged devices.",
  "   - Save the policy before step 4.",
];
const KEY_STEP = [
  "4. **Make an auth key for the tunnel's device.** Under **Settings → Keys**, generate an auth key with the tag `tag:ob1-funnel`. If the tag isn't offered, the policy from step 3 isn't saved yet. Leave it not reusable and not ephemeral. A device that joins with a tag has key expiry off, so the tunnel does not drop out after some months.",
];

test("U96 the policy step shows the tag-only policy, how to add it to sections a policy already has, and to save it before making the key", () => {
  const step = steps()[stepIndex("Allow Funnel for one tag")];
  const [policy, ...lines] = jsonBlocks(step);
  // The block ends with a comma so that it can be pasted before another section; the policy file allows one.
  assert.match(policy, /\],\n\s*$/);
  assert.deepEqual(JSON.parse(`{${policy.trimEnd().replace(/,$/, "")}}`), {
    tagOwners: { "tag:ob1-funnel": ["autogroup:admin"] },
    nodeAttrs: [{ target: ["tag:ob1-funnel"], attr: ["funnel"] }],
  });
  assert.match(step, /If your policy already has a `tagOwners` or a `nodeAttrs` section, don't add a second one\./);
  assert.deepEqual(lines.map((l) => l.trim()), [
    '"tag:ob1-funnel": ["autogroup:admin"],',
    '{ "target": ["tag:ob1-funnel"], "attr": ["funnel"] },',
  ]);
  assert.match(step, /If `nodeAttrs` already gives `funnel` to `autogroup:member`, Tailscale's default, every member's own devices can use Funnel too\./);
  assert.match(step, /To keep Funnel to the tag, remove that entry unless you use Funnel from your own devices\./);
  assert.match(step, /because `autogroup:member` doesn't include tagged devices\./);
  assert.match(step, /Save the policy before step 4\./);
  const key = steps()[stepIndex("Make an auth key")];
  assert.match(key, /If the tag isn't offered, the policy from step 3 isn't saved yet\./);
  // Whole lines: JSON.parse keeps the last of two equal keys, a block in another language isn't parsed
  // at all, and a sentence added beside a pinned one could reverse it.
  assert.deepEqual(step.trimEnd().split("\n"), POLICY_STEP);
  assert.deepEqual(key.trimEnd().split("\n"), KEY_STEP);
});
