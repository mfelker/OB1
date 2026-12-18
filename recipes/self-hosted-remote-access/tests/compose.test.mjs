/**
 * compose.test.mjs: unit tests U57-U72 for docker-compose.yml (contracts/compose.md).
 *
 * Each test reads the result of the real `docker compose config` for this folder, with a throwaway
 * env file standing in for the recipe's `.env`. No container is ever started. Without docker the
 * tests are skipped by node:test (reported as skipped, never as passed), as in spec 006.
 *
 * Run: node --test tests/compose.test.mjs   (from recipes/self-hosted-remote-access/)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RECIPE = fileURLToPath(new URL("..", import.meta.url));
const hasDocker = spawnSync("docker", ["compose", "version"], { stdio: "ignore" }).status === 0;
const skip = hasDocker ? false : "docker compose is not available";

/** Placeholder settings the throwaway env file carries (test values, not secrets). */
const ENV = {
  OB1_STACK_NETWORK: "test-stack_default",
  TS_AUTHKEY: "tskey-auth-test-placeholder",
  TS_HOSTNAME: "ob1-brain-test",
  TUNNEL_TOKEN: "test-tunnel-token-placeholder",
};

/** Run `docker compose <args>` for the recipe with `env` as its env file; returns stdout. */
function compose(args, env = ENV) {
  const r = composeRaw(args, env);
  assert.equal(r.code, 0, r.stderr);
  return r.stdout;
}

const services = (profile) => compose([...(profile ? ["--profile", profile] : []), "config", "--services"]).split("\n").filter(Boolean).sort();

test("U58 --profile funnel gives exactly filter and tailscale", { skip }, () => {
  assert.deepEqual(services("funnel"), ["filter", "tailscale"]);
});

test("U57 with no profile named, config --services lists no service", { skip }, () => {
  assert.deepEqual(services(), []);
});

/** `docker compose config` for `profile` as parsed JSON. */
const config = (profile, env) => JSON.parse(compose(["--profile", profile, "config", "--format", "json"], env));

test("U59 no funnel-profile service publishes a host port", { skip }, () => {
  for (const [name, svc] of Object.entries(config("funnel").services)) assert.equal(svc.ports, undefined, name);
});

const ROTATION = { driver: "json-file", options: { "max-size": "10m", "max-file": "5" } };

test("U60 every funnel-profile service uses json-file logging at 10m x 5", { skip }, () => {
  for (const [name, svc] of Object.entries(config("funnel").services)) assert.deepEqual(svc.logging, ROTATION, name);
});

test("U61 every funnel-profile service joins the external network named by OB1_STACK_NETWORK", { skip }, () => {
  const c = config("funnel");
  const external = Object.entries(c.networks ?? {}).filter(([, n]) => n.external && n.name === ENV.OB1_STACK_NETWORK).map(([k]) => k);
  assert.equal(external.length, 1, JSON.stringify(c.networks));
  for (const [name, svc] of Object.entries(c.services)) assert.deepEqual(Object.keys(svc.networks ?? {}), external, name);
});

test("U62 every funnel-profile image is pinned to a version tag, none latest or untagged", { skip }, () => {
  for (const [name, svc] of Object.entries(config("funnel").services)) {
    assert.match(svc.image, /:v?\d+[\w.-]*$/, name);
    assert.doesNotMatch(svc.image, /:latest$/, name);
  }
});

test("U63 tailscale runs in userspace mode", { skip }, () => {
  assert.equal(config("funnel").services.tailscale.environment?.TS_USERSPACE, "true");
});

test("U64 TS_SERVE_CONFIG names a file inside a directory bind mount of tunnel/funnel", { skip }, () => {
  const ts = config("funnel").services.tailscale;
  const mount = (ts.volumes ?? []).find((v) => v.type === "bind" && v.source === join(RECIPE, "tunnel", "funnel"));
  assert.ok(mount, JSON.stringify(ts.volumes));
  assert.equal(ts.environment?.TS_SERVE_CONFIG, `${mount.target}/serve.json`);
});

test("U65 TS_AUTHKEY and TS_HOSTNAME take their values from the recipe's .env", { skip }, () => {
  const env = config("funnel").services.tailscale.environment ?? {};
  assert.equal(env.TS_AUTHKEY, ENV.TS_AUTHKEY);
  assert.equal(env.TS_HOSTNAME, ENV.TS_HOSTNAME);
});

test("U66 the filter service targets http://api-gw:8000 and listens on 8080", { skip }, () => {
  const env = config("funnel").services.filter.environment ?? {};
  assert.equal(env.UPSTREAM, "http://api-gw:8000");
  assert.equal(env.PORT, "8080");
});

test("U85 the filter service runs filter/filter.mjs from a read-only mount of the recipe's filter folder", { skip }, () => {
  const f = config("funnel").services.filter;
  const mount = (f.volumes ?? []).find((v) => v.type === "bind" && v.source === join(RECIPE, "filter"));
  assert.ok(mount, JSON.stringify(f.volumes));
  assert.equal(mount.read_only, true);
  assert.deepEqual(f.command, ["node", `${mount.target}/filter.mjs`]);
});

test("U67 tailscale keeps /var/lib/tailscale on a named volume", { skip }, () => {
  const c = config("funnel");
  const state = (c.services.tailscale.volumes ?? []).find((v) => v.target === "/var/lib/tailscale");
  assert.equal(state?.type, "volume", JSON.stringify(c.services.tailscale.volumes));
  assert.ok(c.volumes?.[state.source], `volume ${state.source} is declared`);
  assert.equal(c.services.tailscale.environment?.TS_STATE_DIR, "/var/lib/tailscale");
});

test("U68 no recipe service has any MCP_* environment setting", { skip }, () => {
  for (const profile of ["funnel", "cloudflare"]) {
    for (const [name, svc] of Object.entries(config(profile).services)) {
      assert.deepEqual(Object.keys(svc.environment ?? {}).filter((k) => k.startsWith("MCP_")), [], `${profile}/${name}`);
    }
  }
});

/** Spec 006's services (its lean stack plus the optional ui and images profiles). */
const STACK_SERVICES = ["api-gw", "db", "functions", "ob1-init", "rest", "storage", "studio", "meta", "imgproxy"];

test("U69 no recipe service is named after, or depends_on, a spec 006 service", { skip }, () => {
  for (const profile of ["funnel", "cloudflare"]) {
    for (const [name, svc] of Object.entries(config(profile).services)) {
      assert.equal(STACK_SERVICES.includes(name), false, `${profile}/${name}`);
      assert.deepEqual(Object.keys(svc.depends_on ?? {}).filter((d) => STACK_SERVICES.includes(d)), [], `${profile}/${name}`);
    }
  }
});

test("U70 --profile cloudflare gives exactly filter and cloudflared", { skip }, () => {
  assert.deepEqual(services("cloudflare"), ["cloudflared", "filter"]);
});

test("U71 cloudflared takes TUNNEL_TOKEN from .env and runs the tunnel with --no-autoupdate", { skip }, () => {
  const cf = config("cloudflare").services.cloudflared;
  assert.equal(cf.environment?.TUNNEL_TOKEN, ENV.TUNNEL_TOKEN);
  assert.deepEqual(cf.command, ["tunnel", "--no-autoupdate", "run"]);
});

test("U72 cloudflared publishes no port, rotates logs at 10m x 5, joins the external network and is pinned", { skip }, () => {
  const c = config("cloudflare");
  const cf = c.services.cloudflared;
  assert.equal(cf.ports, undefined);
  assert.deepEqual(cf.logging, ROTATION);
  assert.deepEqual(Object.keys(cf.networks ?? {}), Object.keys(c.services.filter.networks));
  assert.match(cf.image, /:\d{4}\.\d+\.\d+$/);
});

/** Run `docker compose` with `env`; returns { code, stderr } without asserting. */
function composeRaw(args, env) {
  const dir = mkdtempSync(join(tmpdir(), "ob1-compose-"));
  try {
    const envFile = join(dir, ".env");
    writeFileSync(envFile, Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n") + "\n");
    const r = spawnSync("docker", ["compose", "--project-directory", RECIPE, "--env-file", envFile, ...args], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: process.env.HOME } });
    return { code: r.status, stdout: r.stdout, stderr: r.stderr };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test("U86 each profile's config works with only its own settings in .env", { skip }, () => {
  const { TUNNEL_TOKEN, ...funnelOnly } = ENV;
  const { TS_AUTHKEY, TS_HOSTNAME, ...cloudflareOnly } = ENV;
  const funnel = composeRaw(["--profile", "funnel", "config", "--quiet"], funnelOnly);
  assert.equal(funnel.code, 0, funnel.stderr);
  const cloudflare = composeRaw(["--profile", "cloudflare", "config", "--quiet"], cloudflareOnly);
  assert.equal(cloudflare.code, 0, cloudflare.stderr);
});
