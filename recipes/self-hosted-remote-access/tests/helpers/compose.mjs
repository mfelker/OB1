/**
 * Shared compose helpers: the real `docker compose` for this recipe with a throwaway env file in
 * place of the recipe's `.env`. No container is ever started. `skip` is false when docker compose is
 * available, else the reason node:test reports the test skipped (never passed), as in spec 006.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const RECIPE = fileURLToPath(new URL("../..", import.meta.url));
export const skip = spawnSync("docker", ["compose", "version"], { stdio: "ignore" }).status === 0 ? false : "docker compose is not available";

/** Placeholder settings the throwaway env file carries (test values, not secrets). */
export const ENV = {
  OB1_STACK_NETWORK: "test-stack_default",
  TS_AUTHKEY: "tskey-auth-test-placeholder",
  TS_HOSTNAME: "ob1-brain-test",
  TUNNEL_TOKEN: "test-tunnel-token-placeholder",
};

/** Run `docker compose` with `env`; returns { code, stderr } without asserting. */
export function composeRaw(args, env) {
  const dir = mkdtempSync(join(tmpdir(), "ob1-compose-"));
  try {
    const envFile = join(dir, ".env");
    writeFileSync(envFile, Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n") + "\n");
    const r = spawnSync("docker", ["compose", "--project-directory", RECIPE, "--env-file", envFile, ...args], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: process.env.HOME } });
    return { code: r.status, stdout: r.stdout, stderr: r.stderr };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

