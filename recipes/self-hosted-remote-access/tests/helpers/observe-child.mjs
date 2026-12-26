/**
 * Preload for a child `node` process (`node --import <this file> <script>`, spawned with an IPC
 * channel), to watch how the script uses its environment.
 *
 * - When the script's server listens, the parent gets { port, requestedPort, requestedHost }. What the
 *   script asked for is recorded, and a free port on 127.0.0.1 is bound in its place. So a test can pass
 *   any PORT, and no other test's server on 127.0.0.1 can hold the same port and answer for it.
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
process.channel.unref(); // the channel must not keep a script running that would exit on its own

const listen = net.Server.prototype.listen;
net.Server.prototype.listen = function (...args) {
  const asked = typeof args[0] === "object" && args[0] !== null ? args[0] : { port: args[0], host: typeof args[1] === "string" ? args[1] : undefined };
  this.once("listening", () => process.send({ port: this.address().port, requestedPort: asked.port, requestedHost: asked.host ?? "every interface" }));
  return listen.call(this, 0, "127.0.0.1", ...args.filter((arg) => typeof arg === "function"));
};
