/**
 * The outside-in check (contracts/check.md).
 *
 * Usage: OB1_PUBLIC_KEY=... node check.mjs <public HTTPS address>
 */
import { fileURLToPath } from "node:url";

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
