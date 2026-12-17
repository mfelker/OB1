// Spec 018 stream B: readBounded (research R3, FR-012).
import { assertEquals } from "jsr:@std/assert@1";
import { BODY_LIMIT_BYTES, readBounded } from "../lib/body_limit.ts";
import { publicRequest, sizedBody } from "./helpers/requests.ts";

const LIMIT = 262_144;

Deno.test("U244 a body of exactly 262,144 bytes with no stated length is accepted and returned whole", async () => {
  const sized = sizedBody(LIMIT, { statedLength: "none" });
  const request = publicRequest({ body: sized.stream, headers: sized.headers });
  const result = await readBounded(request);
  assertEquals(BODY_LIMIT_BYTES, LIMIT);
  assertEquals(result, { ok: true, text: "a".repeat(LIMIT) });
});

Deno.test("U245 a body of 262,145 bytes with no stated length gets 413", async () => {
  const sized = sizedBody(LIMIT + 1, { statedLength: "none" });
  const result = await readBounded(publicRequest({ body: sized.stream, headers: sized.headers }));
  assertEquals(result, { ok: false, status: 413 });
});

Deno.test("U246 a stated length of exactly 262,144, with that body, is accepted", async () => {
  const sized = sizedBody(LIMIT, { statedLength: LIMIT });
  const result = await readBounded(publicRequest({ body: sized.stream, headers: sized.headers }));
  assertEquals(result, { ok: true, text: "a".repeat(LIMIT) });
});

Deno.test("U247 a stated length of 262,145 gets 413 before a single byte is pulled", async () => {
  const sized = sizedBody(LIMIT + 1, { statedLength: LIMIT + 1 });
  const result = await readBounded(publicRequest({ body: sized.stream, headers: sized.headers }));
  assertEquals(result, { ok: false, status: 413 });
  assertEquals(sized.pulledBytes(), 0);
});

Deno.test("U248 a 1 MB body with no stated length gets 413 having pulled at most the limit plus one chunk, and the stream is cancelled", async () => {
  const chunk = 16_384;
  const sized = sizedBody(1_048_576, { statedLength: "none", chunk });
  const result = await readBounded(publicRequest({ body: sized.stream, headers: sized.headers }));
  assertEquals(result, { ok: false, status: 413 });
  assertEquals(sized.pulledBytes() <= LIMIT + chunk, true);
  assertEquals(sized.cancelled(), true);
});

Deno.test("U249 a false stated length (says 10, sends 300 KB) gets 413, with the same bound on bytes pulled", async () => {
  const chunk = 16_384;
  const sized = sizedBody(300_000, { statedLength: 10, chunk });
  const result = await readBounded(publicRequest({ body: sized.stream, headers: sized.headers }));
  assertEquals(result, { ok: false, status: 413 });
  assertEquals(sized.pulledBytes() <= LIMIT + chunk, true);
  assertEquals(sized.cancelled(), true);
});

Deno.test("U250 the limit counts bytes, not characters: 131,073 two-byte characters (262,146 bytes) get 413", async () => {
  const fits = await readBounded(publicRequest({ body: "é".repeat(131_072) }));
  assertEquals(fits, { ok: true, text: "é".repeat(131_072) });
  const over = await readBounded(publicRequest({ body: "é".repeat(131_073) }));
  assertEquals(over, { ok: false, status: 413 });
});

Deno.test("U251 an empty body, and a request with no body, are accepted as the empty string", async () => {
  assertEquals(await readBounded(publicRequest({ body: "" })), { ok: true, text: "" });
  assertEquals(await readBounded(publicRequest({ method: "GET" })), { ok: true, text: "" });
  assertEquals(await readBounded(publicRequest({ method: "POST" })), { ok: true, text: "" });
});
