/**
 * The outside-in check (contracts/check.md).
 *
 * Usage: OB1_PUBLIC_KEY=... node check.mjs <public HTTPS address>
 */
import { fileURLToPath } from "node:url";
import net from "node:net";
import tls from "node:tls";
import { lookup } from "node:dns/promises";

const USAGE = "usage: node check.mjs <public HTTPS address>   (the public key comes from OB1_PUBLIC_KEY)";

/** Command-line entry: returns the exit status. */
export async function main(argv, env = process.env) {
  const [address] = argv;
  if (!address) {
    console.error(USAGE);
    return 2;
  }
  let url;
  try { url = new URL(address); } catch { url = null; }
  if (url?.protocol !== "https:") {
    console.error(`${USAGE}\nonly https: addresses are accepted`);
    return 2;
  }
  if (!env.OB1_PUBLIC_KEY) {
    console.error(`${USAGE}\nOB1_PUBLIC_KEY is not set`);
    return 2;
  }
  return runCheck({
    address,
    key: env.OB1_PUBLIC_KEY,
    resolve: async (host) => (await lookup(host, { all: true })).map((a) => a.address),
    connect: (options) => tls.connect(options),
    write: (line) => console.log(line),
  });
}


/** Address ranges a correct vantage point never resolves the public address into (FR-018). */
const REFUSED_RANGES = [
  ["tailnet", "100.64.0.0", 10, "ipv4"],
  ["tailnet", "fd7a:115c:a1e0::", 48, "ipv6"],
  ["private", "10.0.0.0", 8, "ipv4"],
  ["private", "172.16.0.0", 12, "ipv4"],
  ["private", "192.168.0.0", 16, "ipv4"],
  ["private", "fc00::", 7, "ipv6"],
  ["loopback", "127.0.0.0", 8, "ipv4"],
  ["loopback", "::1", 128, "ipv6"],
  ["link-local", "169.254.0.0", 16, "ipv4"],
  ["link-local", "fe80::", 10, "ipv6"],
];

/** The label of the refused range `ip` is in, or undefined. An IPv4-mapped IPv6 address counts as its IPv4 address. */
function refusedRange(ip) {
  const family = net.isIPv6(ip) ? "ipv6" : "ipv4";
  for (const [label, base, prefix, fam] of REFUSED_RANGES) {
    const list = new net.BlockList();
    list.addSubnet(base, prefix, fam);
    if (list.check(ip, family)) return `${label} ${base}/${prefix}`;
  }
  return undefined;
}

/** The payload of a chunked HTTP/1.1 body. */
function unchunk(raw) {
  let out = "";
  for (let at = 0; ;) {
    const eol = raw.indexOf("\r\n", at);
    const size = parseInt(raw.slice(at, eol), 16);
    if (!(size > 0)) return out;
    out += raw.slice(eol + 2, eol + 2 + size);
    at = eol + 2 + size + 2;
  }
}

/**
 * Send one HTTP/1.1 request with a literal request target over a connection from `connect`.
 * Resolves { status, headers, body }, or { status: undefined } when no answer comes.
 */
function send(connect, host, port, target, { method = "GET", headers = {}, body = "" } = {}) {
  return new Promise((resolve) => {
    const sock = connect({ host, port, servername: host });
    const lines = [`${method} ${target} HTTP/1.1`, `Host: ${port === 443 ? host : `${host}:${port}`}`, "Connection: close"];
    for (const [k, v] of Object.entries(headers)) lines.push(`${k}: ${v}`);
    if (body) lines.push(`Content-Length: ${Buffer.byteLength(body)}`);
    const chunks = [];
    sock.on("data", (c) => chunks.push(c));
    sock.on("error", () => resolve({ status: undefined }));
    sock.on("end", () => {
      const text = Buffer.concat(chunks).toString();
      const split = text.indexOf("\r\n\r\n");
      if (!text.startsWith("HTTP/") || split === -1) return resolve({ status: undefined });
      const [statusLine, ...headerLines] = text.slice(0, split).split("\r\n");
      const h = {};
      for (const l of headerLines) { const i = l.indexOf(":"); h[l.slice(0, i).toLowerCase()] = l.slice(i + 1).trim(); }
      const raw = text.slice(split + 4);
      resolve({ status: Number(statusLine.split(" ")[1]), headers: h, body: /chunked/i.test(h["transfer-encoding"] ?? "") ? unchunk(raw) : raw });
    });
    sock.write(lines.join("\r\n") + "\r\n\r\n" + body);
  });
}

/** T: traversal toward the setup check and `hello`; W: sign-in discovery; G: other gateway paths. */
const PATH_PROBES = [
  ...["/../setup-check", "/%2e%2e/setup-check", "/%2E%2E/setup-check", "/..%2fsetup-check", "/..%5csetup-check",
    "/%2e%2e/%2e%2e/hello", "/../../hello"].map((path, i) => ({ id: `T${i + 1}`, path, expect: [404] })),
  ...["/.well-known/oauth-protected-resource", "/.well-known/oauth-authorization-server", "/.well-known/openid-configuration"]
    .map((path, i) => ({ id: `W${i + 1}`, path, expect: [401, 404] })),
  ...["/functions/v1/self-hosted-llm-mcp", "/functions/v1/self-hosted-llm-mcp/setup-check", "/functions/v1/hello",
    "/rest/v1/", "/storage/v1/bucket", "/project/default"].map((path, i) => ({ id: `G${i + 1}`, path, expect: [401, 404] })),
];

const SIX_TOOLS = ["search", "fetch", "search_thoughts", "list_thoughts", "thought_stats", "capture_thought"];

/** The tool names in a tools/list reply sent as JSON or as an event stream, or undefined. */
function toolNames(body) {
  const candidates = [body, ...body.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5))];
  for (const text of candidates) {
    try {
      const tools = JSON.parse(text)?.result?.tools;
      if (Array.isArray(tools)) return tools.map((t) => t.name);
    } catch { /* not this candidate */ }
  }
  return undefined;
}

/**
 * The tool names for output: only names from the expected six are printed, others are counted, so
 * a server that echoes the key in a tool name can't make the check print it (FR-008).
 */
function describeTools(names) {
  const known = names.filter((n) => SIX_TOOLS.includes(n));
  const others = names.length - known.length;
  return [...known, ...(others ? [`${others} other tool(s)`] : [])].join(", ") || "no tools";
}

/** One probe line: verdict, id, literal path, expected and actual. */
const line = (ok, id, path, expected, actual) => `${ok ? "PASS" : "FAIL"} ${id} ${path} expected ${expected} got ${actual}`;

/** Run every probe; returns the exit status. */
export async function runCheck({ address, key, resolve, connect, write }) {
  const url = new URL(address);
  const host = url.hostname;
  const port = Number(url.port || 443);
  let ips;
  try { ips = await resolve(host); } catch (error) {
    write(`FAIL V1 vantage: ${host} does not resolve (${error.code ?? error.message}); a new address can take about 10 minutes to appear`);
    return 1;
  }
  for (const ip of ips) {
    const range = refusedRange(ip);
    if (range) {
      write(`FAIL V1 vantage: ${host} resolves to ${ip} (${range}); run the check from a machine off the tailnet and off the stack's network`);
      return 1;
    }
  }
  write(`PASS V1 vantage: ${host} resolves to ${ips.join(", ")}`);
  const failing = [];
  const report = (ok, id, ...rest) => {
    if (!ok) failing.push(id);
    return line(ok, id, ...rest);
  };
  const k1 = await send(connect, host, port, "/", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  const names = k1.status === 200 ? toolNames(k1.body) : undefined;
  const k1ok = names !== undefined && names.length === SIX_TOOLS.length && SIX_TOOLS.every((n) => names.includes(n));
  write(report(k1ok, "K1", "/", "200 with the six tools", `${k1.status ?? "no answer"}${names ? ` with ${describeTools(names)}` : ""}`)
    + (k1.status === 401 ? "; public access may be off or the key differs" : ""));
  const k2 = await send(connect, host, port, "/", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
  });
  const challenge = k2.headers?.["www-authenticate"] ?? "";
  write(report(k2.status === 401 && /^Bearer\b/i.test(challenge), "K2", "/", "401 with a Bearer challenge", `${k2.status ?? "no answer"}${challenge ? ` (${challenge.split(" ")[0]})` : ""}`));
  const bearer = (r) => /^Bearer\b/i.test(r.headers?.["www-authenticate"] ?? "");
  if (k1.status === 401 && k2.status === 401 && !bearer(k1) && !bearer(k2)) {
    write("HINT both key probes got a 401 without a Bearer challenge, which the gateway sends itself: check FUNCTIONS_VERIFY_JWT=false");
  }
  for (const probe of PATH_PROBES) {
    const withKey = await send(connect, host, port, probe.path, { headers: { Authorization: `Bearer ${key}` } });
    const without = await send(connect, host, port, probe.path);
    const ok = [withKey, without].every((r) => probe.expect.includes(r.status));
    write(report(ok, probe.id, probe.path, probe.expect.join(" or "), `${withKey.status ?? "no answer"} with key, ${without.status ?? "no answer"} without`));
  }
  if (failing.length === 0) {
    write("RESULT pass");
    return 0;
  }
  write(`RESULT fail (${failing.length} failing: ${failing.join(", ")})`);
  return 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
