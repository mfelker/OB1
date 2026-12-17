import { assertEquals } from "jsr:@std/assert@^1";
import { classifyPath, keysMatch, originalKeyAccepted, publicAccessState, publicKeyAccepted } from "../lib/access.ts";
import { originalRequest, publicRequest } from "./helpers/requests.ts";
import { DIGEST_PAIR, envWith, ORIGINAL_KEY, PUBLIC_KEY, SPACED_KEY } from "./helpers/keys.ts";

Deno.test("U208 /<fn>/public and /<fn>/public/ are public", () => {
  assertEquals(classifyPath("/brain/public"), "public");
  assertEquals(classifyPath("/brain/public/"), "public");
});

Deno.test("U209 /<fn>, /<fn>/, /<fn>/setup-check and /<fn>/other are original", () => {
  for (const path of ["/brain", "/brain/", "/brain/setup-check", "/brain/other"]) {
    assertEquals(classifyPath(path), "original", path);
  }
});

Deno.test("U210 /<fn>/PUBLIC and /<fn>/Public are lookalikes", () => {
  assertEquals(classifyPath("/brain/PUBLIC"), "lookalike");
  assertEquals(classifyPath("/brain/Public"), "lookalike");
});

Deno.test("U211 /<fn>/%70ublic and the double-encoded /<fn>/%2570ublic are lookalikes", () => {
  assertEquals(classifyPath("/brain/%70ublic"), "lookalike");
  assertEquals(classifyPath("/brain/%2570ublic"), "lookalike");
});

Deno.test("U212 /<fn>/public// and /<fn>//public are lookalikes", () => {
  assertEquals(classifyPath("/brain/public//"), "lookalike");
  assertEquals(classifyPath("/brain//public"), "lookalike");
});

Deno.test("U213 /<fn>/public/setup-check, /<fn>/public/x and /<fn>/x/public are lookalikes", () => {
  for (const path of ["/brain/public/setup-check", "/brain/public/x", "/brain/x/public"]) {
    assertEquals(classifyPath(path), "lookalike", path);
  }
});

Deno.test("U214 a segment that starts with public is a lookalike; the other side is original", () => {
  for (const path of ["/brain/publicx", "/brain/Publicity", "/brain/public;a=b", "/brain/public%20"]) {
    assertEquals(classifyPath(path), "lookalike", path);
  }
  for (const path of ["/brain/xpublic", "/brain/pub", "/brain/other"]) {
    assertEquals(classifyPath(path), "original", path);
  }
});

Deno.test("U215 a segment that can't be decoded is compared as it is and doesn't throw", () => {
  assertEquals(classifyPath("/brain/%E0%A4%A"), "original");
  assertEquals(classifyPath("/brain/%ZZ"), "original");
  assertEquals(classifyPath("/brain/public%E0%A4%A"), "lookalike");
});

Deno.test("U216 a function deployed as public fails closed", () => {
  assertEquals(classifyPath("/public"), "lookalike");
  assertEquals(classifyPath("/public/setup-check"), "lookalike");
});

/** Percent-encodes every character of `text` once per round, so a round of decoding undoes one. */
function encodeTimes(text: string, times: number): string {
  let out = text;
  for (let i = 0; i < times; i++) {
    out = Array.from(out, (ch) => "%" + ch.charCodeAt(0).toString(16).padStart(2, "0")).join("");
  }
  return out;
}

Deno.test("U308 a segment still changing after 5 rounds is a lookalike", () => {
  assertEquals(classifyPath("/brain/" + encodeTimes("public", 6)), "lookalike");
  assertEquals(classifyPath("/brain/" + encodeTimes("other", 6)), "lookalike");
  // The other side of the boundary: 5 rounds reach a stable value.
  assertEquals(classifyPath("/brain/" + encodeTimes("other", 5)), "original");
  assertEquals(classifyPath("/brain/" + encodeTimes("public", 5)), "lookalike");
  // A 40 KB segment that changes in every round is classified and ends as a lookalike.
  assertEquals(classifyPath("/brain/%" + "25".repeat(20_000)), "lookalike");
});

Deno.test("U309 a decoded slash or backslash inside a segment is split on", () => {
  for (const path of ["/brain/public%2Fsetup-check", "/brain/x%2Fpublic", "/brain/x%5Cpublic"]) {
    assertEquals(classifyPath(path), "lookalike", path);
  }
  assertEquals(classifyPath("/brain/x%2Fy"), "original");
});

Deno.test("U217 equal keys match", async () => {
  assertEquals(await keysMatch(ORIGINAL_KEY, ORIGINAL_KEY), true);
  assertEquals(await keysMatch(PUBLIC_KEY, PUBLIC_KEY), true);
});

Deno.test("U218 a different, re-cased, prefix, longer or empty given key does not match", async () => {
  const key = ORIGINAL_KEY;
  const flipped = key.slice(0, -1) + (key.endsWith("9") ? "8" : "9");
  assertEquals(await keysMatch(flipped, key), false);
  assertEquals(await keysMatch(key.toUpperCase(), key), false);
  assertEquals(await keysMatch(key.slice(0, 32), key), false);
  assertEquals(await keysMatch(key + "0", key), false);
  assertEquals(await keysMatch("", key), false);
  assertEquals(await keysMatch(null, key), false);
});

Deno.test("U219 an unset, empty or blank expected key never matches", async () => {
  assertEquals(await keysMatch("", undefined), false);
  assertEquals(await keysMatch(null, undefined), false);
  assertEquals(await keysMatch("", ""), false);
  assertEquals(await keysMatch("   ", "   "), false);
  assertEquals(await keysMatch("\t\n", "\t\n"), false);
  assertEquals(await keysMatch(ORIGINAL_KEY, undefined), false);
  assertEquals(await keysMatch(ORIGINAL_KEY, ""), false);
});

Deno.test("U220 keys whose digests share their first two bytes do not match", async () => {
  const [a, b] = DIGEST_PAIR;
  assertEquals(await keysMatch(a, a), true);
  assertEquals(await keysMatch(a, b), false);
  assertEquals(await keysMatch(b, a), false);
});

Deno.test("U221 an unset, empty or whitespace-only public key gives off", () => {
  for (const value of [undefined, "", "   ", "\t\n "]) {
    assertEquals(publicAccessState(envWith({ MCP_PUBLIC_ACCESS_KEY: value })), { state: "off" });
  }
});

Deno.test("U222 a 32-character key gives on, and so does a 64-character one", () => {
  assertEquals(publicAccessState(envWith({ MCP_PUBLIC_ACCESS_KEY: "k".repeat(32) })), { state: "on" });
  assertEquals(publicAccessState(envWith({ MCP_PUBLIC_ACCESS_KEY: PUBLIC_KEY })), { state: "on" });
});

Deno.test("U223 a 31-character key gives misconfigured, shorter than 32", () => {
  assertEquals(publicAccessState(envWith({ MCP_PUBLIC_ACCESS_KEY: "k".repeat(31) })), {
    state: "misconfigured",
    reason: "MCP_PUBLIC_ACCESS_KEY is shorter than 32 characters.",
  });
});

Deno.test("U224 a public key equal to MCP_ACCESS_KEY gives misconfigured, same as", () => {
  assertEquals(publicAccessState(envWith({ MCP_PUBLIC_ACCESS_KEY: ORIGINAL_KEY })), {
    state: "misconfigured",
    reason: "MCP_PUBLIC_ACCESS_KEY is the same as MCP_ACCESS_KEY.",
  });
});

Deno.test("U225 a 32+ character key with a space, tab, control character, DEL or non-ASCII character is misconfigured", () => {
  const reason = "MCP_PUBLIC_ACCESS_KEY contains a space or a character that can't be sent in a header.";
  const base = "k".repeat(40);
  for (const bad of [" ", "\t", "\u0001", "\n", "\u007f", "é", "\u2603"]) {
    for (const key of [bad + base, base + bad, base.slice(0, 20) + bad + base.slice(20)]) {
      assertEquals(
        publicAccessState(envWith({ MCP_PUBLIC_ACCESS_KEY: key })),
        { state: "misconfigured", reason },
        JSON.stringify(key),
      );
    }
  }
});

Deno.test("U226 a 32+ character key of ! and ~ gives on", () => {
  assertEquals(publicAccessState(envWith({ MCP_PUBLIC_ACCESS_KEY: "!".repeat(32) })), { state: "on" });
  assertEquals(publicAccessState(envWith({ MCP_PUBLIC_ACCESS_KEY: "~".repeat(32) })), { state: "on" });
  assertEquals(publicAccessState(envWith({ MCP_PUBLIC_ACCESS_KEY: "!~".repeat(20) })), { state: "on" });
});

Deno.test("U227 when several reasons apply, the first in contract order is given", () => {
  const same = "MCP_PUBLIC_ACCESS_KEY is the same as MCP_ACCESS_KEY.";
  const shorter = "MCP_PUBLIC_ACCESS_KEY is shorter than 32 characters.";
  const short31 = "s".repeat(31);
  // Equal and short: "same as" wins.
  assertEquals(
    publicAccessState(envWith({ MCP_PUBLIC_ACCESS_KEY: short31, MCP_ACCESS_KEY: short31 })),
    { state: "misconfigured", reason: same },
  );
  // Short and spaced: "shorter" wins.
  assertEquals(
    publicAccessState(envWith({ MCP_PUBLIC_ACCESS_KEY: "has a space" })),
    { state: "misconfigured", reason: shorter },
  );
  // A short public key with a short original key: the public key's reason.
  assertEquals(
    publicAccessState(envWith({ MCP_PUBLIC_ACCESS_KEY: "p".repeat(31), MCP_ACCESS_KEY: "o".repeat(31) })),
    { state: "misconfigured", reason: shorter },
  );
});

Deno.test("U310 with a valid public key, an original key under 32 characters is misconfigured", () => {
  assertEquals(publicAccessState(envWith({ MCP_ACCESS_KEY: "o".repeat(31) })), {
    state: "misconfigured",
    reason: "MCP_ACCESS_KEY is shorter than 32 characters; public access needs a longer one.",
  });
  assertEquals(publicAccessState(envWith({ MCP_ACCESS_KEY: "o".repeat(32) })), { state: "on" });
  assertEquals(publicAccessState(envWith({ MCP_ACCESS_KEY: undefined })), {
    state: "misconfigured",
    reason: "MCP_ACCESS_KEY is shorter than 32 characters; public access needs a longer one.",
  });
});

Deno.test("U228 Authorization: Bearer <public key> is accepted when the state is on", async () => {
  assertEquals(await publicKeyAccepted(publicRequest({ bearer: PUBLIC_KEY }), envWith()), true);
});

Deno.test("U229 the Bearer scheme is accepted in any letter case", async () => {
  for (const scheme of ["bearer", "BEARER", "bEaReR"]) {
    const request = publicRequest({ headers: { authorization: `${scheme} ${PUBLIC_KEY}` } });
    assertEquals(await publicKeyAccepted(request, envWith()), true, scheme);
  }
});

Deno.test("U230 more than one space between the scheme and the key is accepted", async () => {
  for (const spaces of ["  ", "     "]) {
    const request = publicRequest({ headers: { authorization: `Bearer${spaces}${PUBLIC_KEY}` } });
    assertEquals(await publicKeyAccepted(request, envWith()), true, JSON.stringify(spaces));
  }
});

Deno.test("U231 a missing, empty, bare or space-only Authorization header is refused", async () => {
  assertEquals(await publicKeyAccepted(publicRequest(), envWith()), false);
  for (const value of ["", "Bearer", "Bearer ", "Bearer    "]) {
    const request = publicRequest({ headers: { authorization: value } });
    assertEquals(await publicKeyAccepted(request, envWith()), false, JSON.stringify(value));
  }
});

Deno.test("U232 another scheme, no scheme, no separator, or trailing text is refused", async () => {
  for (const value of [`Basic ${PUBLIC_KEY}`, `Token ${PUBLIC_KEY}`, PUBLIC_KEY, `Bearer ${PUBLIC_KEY} junk`, `Bearer${PUBLIC_KEY}`]) {
    const request = publicRequest({ headers: { authorization: value } });
    assertEquals(await publicKeyAccepted(request, envWith()), false, value);
  }
});

Deno.test("U233 a wrong key, one character short or one character long, is refused", async () => {
  const wrong = PUBLIC_KEY.slice(0, -1) + (PUBLIC_KEY.endsWith("a") ? "b" : "a");
  for (const key of [wrong, PUBLIC_KEY.slice(0, -1), PUBLIC_KEY + "a"]) {
    assertEquals(await publicKeyAccepted(publicRequest({ bearer: key }), envWith()), false, key);
  }
});

Deno.test("U234 two Authorization values, both right, are refused", async () => {
  const headers = new Headers();
  headers.append("authorization", `Bearer ${PUBLIC_KEY}`);
  headers.append("authorization", `Bearer ${PUBLIC_KEY}`);
  assertEquals(headers.get("authorization"), `Bearer ${PUBLIC_KEY}, Bearer ${PUBLIC_KEY}`);
  assertEquals(await publicKeyAccepted(publicRequest({ headers }), envWith()), false);
});

Deno.test("U235 the right Bearer with any ?key= or an empty ?key= is refused", async () => {
  for (const key of ["anything", "", PUBLIC_KEY, ORIGINAL_KEY]) {
    const request = publicRequest({ bearer: PUBLIC_KEY, query: { key } });
    assertEquals(await publicKeyAccepted(request, envWith()), false, JSON.stringify(key));
  }
});

Deno.test("U236 the right Bearer with an x-brain-key header is refused", async () => {
  for (const value of [PUBLIC_KEY, "wrong", ""]) {
    const request = publicRequest({ bearer: PUBLIC_KEY, headers: { "x-brain-key": value } });
    assertEquals(await publicKeyAccepted(request, envWith()), false, JSON.stringify(value));
  }
});

Deno.test("U237 the original key as Bearer is refused", async () => {
  assertEquals(await publicKeyAccepted(publicRequest({ bearer: ORIGINAL_KEY }), envWith()), false);
});

Deno.test("U238 with the state misconfigured, a Bearer equal to the configured value is refused", async () => {
  // Every case sends exactly the configured value, so the state is the only reason to refuse.
  // Not listed, because no Bearer can carry the value: a public key that is unset or empty (the
  // header would be empty, which U231 refuses whatever the state) and a non-ASCII one (a header
  // cannot hold it).
  const cases: [string, Record<string, string | undefined>][] = [
    ["same as the original key", { MCP_PUBLIC_ACCESS_KEY: ORIGINAL_KEY }],
    ["31 characters", { MCP_PUBLIC_ACCESS_KEY: "k".repeat(31) }],
    ["a space inside", { MCP_PUBLIC_ACCESS_KEY: SPACED_KEY }],
    ["short original key", { MCP_ACCESS_KEY: "o".repeat(31) }],
  ];
  for (const [label, overrides] of cases) {
    const getEnv = envWith(overrides);
    const configured = getEnv("MCP_PUBLIC_ACCESS_KEY") ?? "";
    assertEquals(publicAccessState(getEnv).state, "misconfigured", label);
    const request = publicRequest({ bearer: configured });
    assertEquals(request.headers.get("authorization"), `Bearer ${configured}`, label);
    assertEquals(await publicKeyAccepted(request, getEnv), false, label);
  }
  // The same request is accepted once the state is on, so the refusals above come from the state.
  assertEquals(await publicKeyAccepted(publicRequest({ bearer: PUBLIC_KEY }), envWith()), true);
});

Deno.test("U320 the public key sent only in another header or the body is refused", async () => {
  for (const name of ["x-api-key", "x-auth-token", "proxy-authorization"]) {
    const request = publicRequest({ headers: { [name]: PUBLIC_KEY } });
    assertEquals(await publicKeyAccepted(request, envWith()), false, name);
    const bearer = publicRequest({ headers: { [name]: `Bearer ${PUBLIC_KEY}` } });
    assertEquals(await publicKeyAccepted(bearer, envWith()), false, `${name} Bearer`);
  }
  const body = publicRequest({ json: { key: PUBLIC_KEY, api_key: PUBLIC_KEY, token: PUBLIC_KEY } });
  assertEquals(await publicKeyAccepted(body, envWith()), false, "body");
});

Deno.test("U239 a right x-brain-key, and a right ?key= alone, are accepted", async () => {
  assertEquals(await originalKeyAccepted(originalRequest({ key: ORIGINAL_KEY }), envWith()), true);
  assertEquals(await originalKeyAccepted(originalRequest({ key: ORIGINAL_KEY, via: "query" }), envWith()), true);
});

Deno.test("U318 an 8-character original key still authenticates", async () => {
  const getEnv = envWith({ MCP_ACCESS_KEY: "short-k8" });
  assertEquals(await originalKeyAccepted(originalRequest({ key: "short-k8" }), getEnv), true);
  assertEquals(await originalKeyAccepted(originalRequest({ key: "short-k8", via: "query" }), getEnv), true);
  assertEquals(await originalKeyAccepted(originalRequest({ key: "short-k9" }), getEnv), false);
});

Deno.test("U240 a non-empty header wins over the query; an empty header falls through to it", async () => {
  const wrongHeader = originalRequest({ key: "wrong", query: { key: ORIGINAL_KEY } });
  assertEquals(await originalKeyAccepted(wrongHeader, envWith()), false);
  const emptyHeader = originalRequest({ key: "", query: { key: ORIGINAL_KEY } });
  assertEquals(await originalKeyAccepted(emptyHeader, envWith()), true);
  const rightHeader = originalRequest({ key: ORIGINAL_KEY, query: { key: "wrong" } });
  assertEquals(await originalKeyAccepted(rightHeader, envWith()), true);
});

Deno.test("U241 the public key as x-brain-key, as ?key= and as Bearer is refused", async () => {
  assertEquals(await originalKeyAccepted(originalRequest({ key: PUBLIC_KEY }), envWith()), false);
  assertEquals(await originalKeyAccepted(originalRequest({ key: PUBLIC_KEY, via: "query" }), envWith()), false);
  const bearer = originalRequest({ headers: { authorization: `Bearer ${PUBLIC_KEY}` } });
  assertEquals(await originalKeyAccepted(bearer, envWith()), false);
});

Deno.test("U242 with MCP_ACCESS_KEY unset or blank, every given key is refused", async () => {
  for (const value of [undefined, "", "   "]) {
    const getEnv = envWith({ MCP_ACCESS_KEY: value });
    const label = JSON.stringify(value);
    assertEquals(await originalKeyAccepted(originalRequest({ key: ORIGINAL_KEY }), getEnv), false, label);
    assertEquals(await originalKeyAccepted(originalRequest({ key: "", via: "query" }), getEnv), false, label);
    assertEquals(await originalKeyAccepted(originalRequest({ key: " ", via: "query" }), getEnv), false, label);
    assertEquals(await originalKeyAccepted(originalRequest(), getEnv), false, label);
  }
});

Deno.test("U243 the original key sent only as Authorization: Bearer is refused", async () => {
  const request = originalRequest({ headers: { authorization: `Bearer ${ORIGINAL_KEY}` } });
  assertEquals(await originalKeyAccepted(request, envWith()), false);
});
