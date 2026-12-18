/**
 * Preload for a child `node` process (`node --import <this file> <script>`, spawned with an IPC
 * channel). Once the script's server listens, it sends the parent { port, envReads }: the port the
 * server really has, so a test can pass PORT=0 and never reuse a released port, and the names of the
 * environment variables the script has read so far, however it reads them (Node's own reads are left out).
 */
import net from "node:net";

const reads = new Set();
/** Record `key` unless the read comes from Node itself (frame 0 is the message, 1 and 2 are this file). */
const note = (key) => {
  const caller = new Error().stack.split("\n")[3] ?? "";
  if (typeof key === "string" && !caller.includes("node:")) reads.add(key);
};
process.env = new Proxy(process.env, {
  get(env, key) { note(key); return env[key]; },
  has(env, key) { note(key); return key in env; },
  ownKeys(env) { note("<every name>"); return Reflect.ownKeys(env); },
});

const listen = net.Server.prototype.listen;
net.Server.prototype.listen = function (...args) {
  this.once("listening", () => process.send({ port: this.address().port, envReads: [...reads].sort() }));
  return listen.apply(this, args);
};
