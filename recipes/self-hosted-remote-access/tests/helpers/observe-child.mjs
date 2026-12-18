/**
 * Preload for a child `node` process (`node --import <this file> <script>`, spawned with an IPC
 * channel), to watch how the script uses its environment.
 *
 * - When the script's server listens, the parent gets { port, address, requestedPort }. The port the
 *   script asked for is recorded, and a free one is bound in its place, so a test can pass any PORT
 *   without racing another process for it.
 * - When the parent sends "reads", it gets { envReads }: every environment variable the script has read
 *   so far. Reads made by Node itself are left out, so `console.log(process.env)` isn't seen.
 */
import net from "node:net";

const reads = new Set();
/**
 * Record `key` unless the read comes from Node itself. The caller is the first stack frame after this
 * file's two, skipping built-ins such as `Object.hasOwnProperty (<anonymous>)`.
 */
const note = (key) => {
  const caller = new Error().stack.split("\n").slice(3).find((frame) => !frame.includes("(<anonymous>)")) ?? "";
  if (typeof key === "string" && !caller.includes("node:")) reads.add(key);
};
process.env = new Proxy(process.env, {
  get(env, key) { note(key); return env[key]; },
  has(env, key) { note(key); return key in env; },
  getOwnPropertyDescriptor(env, key) { note(key); return Reflect.getOwnPropertyDescriptor(env, key); },
  ownKeys(env) { note("<every name>"); return Reflect.ownKeys(env); },
});
process.on("message", (message) => { if (message === "reads") process.send({ envReads: [...reads].sort() }); });

const listen = net.Server.prototype.listen;
net.Server.prototype.listen = function (requestedPort, ...rest) {
  this.once("listening", () => process.send({ ...this.address(), requestedPort }));
  return listen.call(this, 0, ...rest);
};
