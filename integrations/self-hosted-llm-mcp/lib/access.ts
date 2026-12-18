// Spec 018: the public address, its key and the original key.
// Stream K fills these in test-first; the signatures are frozen seams.
import type { AddressKind, GetEnv, PublicAccessState } from "./types.ts";

const MAX_DECODE_ROUNDS = 5;
const MIN_KEY_LENGTH = 32;

/** One round of decoding; a segment that can't be decoded stays as it is. */
function decodeOnce(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * Decodes a segment until it stops changing, at most MAX_DECODE_ROUNDS times.
 * `stable` is false when the segment would still change after the last round.
 */
function decode(segment: string): { value: string; stable: boolean } {
  let current = segment;
  for (let round = 0; round < MAX_DECODE_ROUNDS; round++) {
    const next = decodeOnce(current);
    if (next === current) return { value: current, stable: true };
    current = next;
  }
  return { value: current, stable: decodeOnce(current) === current };
}

/** Whether a path is the public address, a look-alike of it, or the original address. */
export function classifyPath(pathname: string): AddressKind {
  const parts = pathname.split("/");
  if (decode(parts[1] ?? "").value.toLowerCase() === "public") return "lookalike";
  if (parts[2] === "public" && (parts.length === 3 || (parts.length === 4 && parts[3] === ""))) {
    return "public";
  }
  const lookalike = parts.slice(2).some((segment) => {
    const { value, stable } = decode(segment);
    return !stable || value.split(/[/\\]/).some((part) => part.toLowerCase().startsWith("public"));
  });
  if (lookalike) return "lookalike";
  return "original";
}

/** Public access state from the settings, read on every call. */
export function publicAccessState(getEnv: GetEnv): PublicAccessState {
  const publicKey = getEnv("MCP_PUBLIC_ACCESS_KEY");
  if (publicKey === undefined || publicKey.trim() === "") return { state: "off" };
  if (publicKey === getEnv("MCP_ACCESS_KEY")) {
    return { state: "misconfigured", reason: "MCP_PUBLIC_ACCESS_KEY is the same as MCP_ACCESS_KEY." };
  }
  if (publicKey.length < MIN_KEY_LENGTH) {
    return { state: "misconfigured", reason: "MCP_PUBLIC_ACCESS_KEY is shorter than 32 characters." };
  }
  if (!/^[\x21-\x7e]+$/.test(publicKey)) {
    return {
      state: "misconfigured",
      reason: "MCP_PUBLIC_ACCESS_KEY contains a space or a character that can't be sent in a header.",
    };
  }
  if ((getEnv("MCP_ACCESS_KEY") ?? "").length < MIN_KEY_LENGTH) {
    return {
      state: "misconfigured",
      reason: "MCP_ACCESS_KEY is shorter than 32 characters; public access needs a longer one.",
    };
  }
  return { state: "on" };
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

/** Compares a given key with the expected one. */
export async function keysMatch(given: string | null, expected: string | undefined): Promise<boolean> {
  if (expected === undefined || expected.trim() === "") return false;
  if (given === null) return false;
  const [givenDigest, expectedDigest] = await Promise.all([sha256(given), sha256(expected)]);
  let difference = 0;
  for (let i = 0; i < expectedDigest.length; i++) difference |= givenDigest[i] ^ expectedDigest[i];
  return difference === 0;
}

/** Whether a request carries the public key the way the public address accepts it. */
export async function publicKeyAccepted(request: Request, getEnv: GetEnv): Promise<boolean> {
  if (publicAccessState(getEnv).state !== "on") return false;
  if (new URL(request.url).searchParams.has("key")) return false;
  if (request.headers.has("x-brain-key")) return false;
  const authorization = request.headers.get("authorization") ?? "";
  const match = /^bearer +(.*)$/i.exec(authorization);
  if (match === null) return false;
  return await keysMatch(match[1], getEnv("MCP_PUBLIC_ACCESS_KEY"));
}

/** Whether a request carries the original key the way the original address accepts it. */
export function originalKeyAccepted(request: Request, getEnv: GetEnv): Promise<boolean> {
  const given = request.headers.get("x-brain-key") || new URL(request.url).searchParams.get("key");
  return keysMatch(given, getEnv("MCP_ACCESS_KEY"));
}
