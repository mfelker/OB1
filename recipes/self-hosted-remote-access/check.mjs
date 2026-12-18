/**
 * The outside-in check (contracts/check.md).
 *
 * Usage: OB1_PUBLIC_KEY=... node check.mjs <public HTTPS address>
 */
import { fileURLToPath } from "node:url";

const USAGE = "usage: node check.mjs <public HTTPS address>   (the public key comes from OB1_PUBLIC_KEY)";

/** Command-line entry: returns the exit status. */
export function main(argv) {
  const [address] = argv;
  if (!address) {
    console.error(USAGE);
    return 2;
  }
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
