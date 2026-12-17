/**
 * Placeholder keys for spec 018 tests. None of these is a real secret.
 * Shapes are checked by H20-H25 in helpers_test.ts.
 */
import type { GetEnv } from "../../lib/types.ts";

/** The original key (MCP_ACCESS_KEY): 64 hex characters. */
export const ORIGINAL_KEY: string = "0a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f9";
/** The public key (MCP_PUBLIC_ACCESS_KEY): 64 hex characters, different from the original. */
export const PUBLIC_KEY: string = "f9e8d7c6b5a4938271605f4e3d2c1b0af9e8d7c6b5a4938271605f4e3d2c1b0a";
/** 31 characters: one under the floor. */
export const SHORT_KEY: string = "short-placeholder-key-31-chars!";
/** 40 characters with a space inside. */
export const SPACED_KEY: string = "spaced placeholder key of forty chars!!!";
/** 40 characters with a non-ASCII character inside. */
export const NON_ASCII_KEY: string = "non-ascii-placeholder-key-é-forty-chars!";
/** Two 64-character keys whose SHA-256 digests share their first two bytes (0x14 0x2a), found by a short search. */
export const DIGEST_PAIR: readonly [string, string] = [
  "u220-digest-prefix-fixture-000199-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "u220-digest-prefix-fixture-000259-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
];

export const TEST_MODEL_BASE = "http://model.test/v1";
export const TEST_EMBEDDING_MODEL = "embed-1536";
export const TEST_CHAT_MODEL = "chat-small";

/**
 * A getEnv with both keys and working model settings. An override replaces a
 * setting; an override of `undefined` unsets it.
 */
export function envWith(overrides: Record<string, string | undefined> = {}): GetEnv {
  const env: Record<string, string | undefined> = {
    MCP_ACCESS_KEY: ORIGINAL_KEY,
    MCP_PUBLIC_ACCESS_KEY: PUBLIC_KEY,
    EMBEDDING_API_BASE: TEST_MODEL_BASE,
    EMBEDDING_MODEL: TEST_EMBEDDING_MODEL,
    CHAT_MODEL: TEST_CHAT_MODEL,
    ...overrides,
  };
  return (name) => env[name];
}
