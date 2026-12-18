/**
 * The outside-in check (contracts/check.md).
 *
 * Usage: OB1_PUBLIC_KEY=... node check.mjs <public HTTPS address>
 */
import { fileURLToPath } from "node:url";
import net from "node:net";

const USAGE = "usage: node check.mjs <public HTTPS address>   (the public key comes from OB1_PUBLIC_KEY)";

/** Command-line entry: returns the exit status. */
export function main(argv, env = process.env) {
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
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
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

/** The label of the refused range `ip` is in, or undefined. */
function refusedRange(ip) {
  const family = net.isIPv6(ip) ? "ipv6" : "ipv4";
  for (const [label, base, prefix, fam] of REFUSED_RANGES) {
    const list = new net.BlockList();
    list.addSubnet(base, prefix, fam);
    if (fam === family && list.check(ip, family)) return `${label} ${base}/${prefix}`;
  }
  return undefined;
}

/** Run every probe; returns the exit status. */
export async function runCheck({ address, key, resolve, connect, write }) {
  const host = new URL(address).hostname;
  const ips = await resolve(host);
  for (const ip of ips) {
    const range = refusedRange(ip);
    if (range) {
      write(`FAIL V1 vantage: ${host} resolves to ${ip} (${range}); run the check from a machine off the tailnet and off the stack's network`);
      return 1;
    }
  }
  write(`PASS V1 vantage: ${host} resolves to ${ips.join(", ")}`);
  return 0;
}
