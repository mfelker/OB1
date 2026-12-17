import { assertEquals } from "jsr:@std/assert@^1";
import { classifyPath } from "../lib/access.ts";

Deno.test("U208 /<fn>/public and /<fn>/public/ are public", () => {
  assertEquals(classifyPath("/brain/public"), "public");
  assertEquals(classifyPath("/brain/public/"), "public");
});
