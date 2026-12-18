/**
 * check.test.mjs: unit tests U21-U56 for check.mjs (contracts/check.md).
 *
 * The CLI is spawned for usage errors and for the real-resolver vantage refusal. Everything else
 * drives the importable `runCheck()` with an injected resolver (chosen addresses) and connector
 * (TLS to a local fake tunnel with a throwaway certificate, tests/helpers/tls.mjs). Localhost only.
 *
 * Run: node --test tests/check.test.mjs   (from recipes/self-hosted-remote-access/)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const CHECK_FILE = fileURLToPath(new URL("../check.mjs", import.meta.url));
const SAMPLE_KEY = "Zx7Qp2Lm9Vt4Rk8Wn3Yh6Jd1Fs5Gb0Ce";

/** Spawn the CLI with `args` and only the given environment (plus PATH). */
function cli(args, env = {}) {
  const r = spawnSync(process.execPath, [CHECK_FILE, ...args], { env: { PATH: process.env.PATH, ...env }, encoding: "utf8", timeout: 20000 });
  return { code: r.status, out: r.stdout + r.stderr };
}

test("U21 with no address argument the CLI exits 2 with a usage line", () => {
  const r = cli([], { OB1_PUBLIC_KEY: SAMPLE_KEY });
  assert.equal(r.code, 2, r.out);
  assert.match(r.out, /^usage: node check\.mjs <public HTTPS address>/m);
});

test("U22 with an http:// address the CLI exits 2", () => {
  const r = cli(["http://brain.test/"], { OB1_PUBLIC_KEY: SAMPLE_KEY });
  assert.equal(r.code, 2, r.out);
  assert.match(r.out, /only https:/);
});

test("U23 with OB1_PUBLIC_KEY unset or empty the CLI exits 2", () => {
  for (const env of [{}, { OB1_PUBLIC_KEY: "" }]) {
    const r = cli(["https://brain.test/"], env);
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /OB1_PUBLIC_KEY is not set/);
  }
});
