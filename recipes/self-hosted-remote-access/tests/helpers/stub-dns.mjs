/**
 * Preload for a spawned `node check.mjs` (`node --import <this file> …`): name lookups without a network.
 * STUB_DNS is the comma-separated list of addresses the check is told; empty means the name doesn't
 * resolve. Connections to the name go to 127.0.0.1, where the test's fake tunnel listens.
 */
import dns from "node:dns";
import { syncBuiltinESMExports } from "node:module";

const addresses = (process.env.STUB_DNS ?? "").split(",").filter(Boolean).map((address) => ({ address, family: address.includes(":") ? 6 : 4 }));

dns.promises.lookup = async (host, options) => {
  if (!addresses.length) throw Object.assign(new Error(`getaddrinfo ENOTFOUND ${host}`), { code: "ENOTFOUND" });
  return options?.all ? addresses : addresses[0];
};
dns.lookup = (_host, options, callback) => (options?.all ? callback(null, [{ address: "127.0.0.1", family: 4 }]) : callback(null, "127.0.0.1", 4));
syncBuiltinESMExports();
