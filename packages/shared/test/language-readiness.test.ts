// Database-independent unit tests (FD-3). Synthetic hash strings only.
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  evaluateLanguageReadiness,
  LANGUAGE_STATUSES,
  type LanguageVersionState,
} from "../src/language-readiness.ts";
import { REQUIRED_PUBLICATION_LANGUAGES } from "../src/languages.ts";

const ready = (hash: string): LanguageVersionState => ({
  status: "verified",
  currentTextHash: hash,
  verificationRecordTextHash: hash,
});

describe("evaluateLanguageReadiness (section 14.4, publish check 5)", () => {
  test("all three languages are required (requirement R5)", () => {
    assert.deepEqual([...REQUIRED_PUBLICATION_LANGUAGES], ["bn", "hi", "en"]);
  });

  test("exactly three stored statuses: draft, verified, withheld (founder decision, 2 Dec 2026)", () => {
    assert.deepEqual([...LANGUAGE_STATUSES], ["draft", "verified", "withheld"]);
  });

  test("ready when bn, hi and en are verified with matching hashes", () => {
    const result = evaluateLanguageReadiness({
      bn: ready("synthetic-hash-1"),
      hi: ready("synthetic-hash-2"),
      en: ready("synthetic-hash-3"),
    });
    assert.equal(result.ready, true);
    assert.deepEqual(result.problems, []);
  });

  test("a language with no text (absent) is not_present", () => {
    const result = evaluateLanguageReadiness({
      bn: ready("h1"),
    });
    assert.equal(result.ready, false);
    assert.deepEqual(result.problems, [
      { language: "hi", reason: "not_present" },
      { language: "en", reason: "not_present" },
    ]);
  });

  test("draft and withheld are not_verified", () => {
    for (const status of ["draft", "withheld"] as const) {
      const result = evaluateLanguageReadiness({
        bn: { status, currentTextHash: "h1", verificationRecordTextHash: "h1" },
        hi: ready("h2"),
        en: ready("h3"),
      });
      assert.equal(result.ready, false, status);
      assert.deepEqual(result.problems, [{ language: "bn", reason: "not_verified" }], status);
    }
  });

  test("verified without a verification record is refused", () => {
    const result = evaluateLanguageReadiness({
      bn: ready("h1"),
      hi: { status: "verified", currentTextHash: "h2", verificationRecordTextHash: null },
      en: ready("h3"),
    });
    assert.deepEqual(result.problems, [{ language: "hi", reason: "no_verification_record" }]);
  });

  test("a text changed after verification is refused (hash mismatch)", () => {
    const result = evaluateLanguageReadiness({
      bn: ready("h1"),
      hi: ready("h2"),
      en: { status: "verified", currentTextHash: "h3-changed", verificationRecordTextHash: "h3" },
    });
    assert.deepEqual(result.problems, [{ language: "en", reason: "hash_mismatch" }]);
  });

  test("verified with a record but no current text is refused", () => {
    const result = evaluateLanguageReadiness({
      bn: { status: "verified", currentTextHash: null, verificationRecordTextHash: "h1" },
      hi: ready("h2"),
      en: ready("h3"),
    });
    assert.deepEqual(result.problems, [{ language: "bn", reason: "hash_mismatch" }]);
  });
});
