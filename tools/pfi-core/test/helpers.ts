// Test helpers. Synthetic byte strings only; nothing here reads a file.
import type { NotEstablishedReason, Outcome } from "../src/outcome.ts";

/** The value of an outcome; throws (failing the test) if it is Not established. */
export function expectValue<T>(outcome: Outcome<T>): T {
  if (!outcome.ok) {
    throw new Error(
      `expected a value, got Not established (${outcome.reason}): ${outcome.detail}`,
    );
  }
  return outcome.value;
}

/** The reason of a Not established outcome; throws (failing the test) if it has a value. */
export function expectReason<T>(outcome: Outcome<T>): NotEstablishedReason {
  if (outcome.ok) {
    throw new Error("expected Not established, got a value");
  }
  return outcome.reason;
}

/** Bytes from space-separated two-digit hex, e.g. "FF 00 7F". */
export function hex(text: string): Uint8Array {
  const tokens = text.trim().split(/\s+/).filter((t) => t.length > 0);
  return Uint8Array.from(
    tokens.map((token) => {
      if (!/^[0-9A-Fa-f]{2}$/.test(token)) {
        throw new Error(`not a two-digit hex byte: "${token}"`);
      }
      return Number.parseInt(token, 16);
    }),
  );
}

/** A new array holding the given arrays one after another. */
export function concat(...parts: readonly Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}
