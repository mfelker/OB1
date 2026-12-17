import { assertEquals } from "jsr:@std/assert@^1";
import { classifyPath } from "../lib/access.ts";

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
