// Database-independent unit tests (FD-3). Synthetic test-only fixture only.
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { evaluateFieldRules } from "../src/field-rules.ts";
import { SYNTHETIC_TEST_ONLY_RULES as RULES } from "./fixtures/synthetic-field-rules.ts";

describe("evaluateFieldRules (section 14.7)", () => {
  test("satisfied when R is verified, D has a determination and O is verified", () => {
    const result = evaluateFieldRules(RULES, {
      synthetic_alpha: "verified",
      synthetic_beta: "not_stated",
      synthetic_gamma: "verified",
    });
    assert.equal(result.satisfied, true);
    assert.deepEqual(result.violations, []);
    assert.deepEqual(result.omittedOptionalFields, []);
  });

  test("R refuses not_stated and not_applicable", () => {
    for (const status of ["not_stated", "not_applicable"] as const) {
      const result = evaluateFieldRules(RULES, {
        synthetic_alpha: status,
        synthetic_beta: "verified",
      });
      assert.equal(result.satisfied, false);
      assert.deepEqual(result.violations, [
        { field: "synthetic_alpha", level: "R", status },
      ]);
    }
  });

  test("R and D refuse unverified", () => {
    const result = evaluateFieldRules(RULES, {
      synthetic_alpha: "unverified",
      synthetic_beta: "unverified",
    });
    assert.equal(result.satisfied, false);
    assert.deepEqual(result.violations, [
      { field: "synthetic_alpha", level: "R", status: "unverified" },
      { field: "synthetic_beta", level: "D", status: "unverified" },
    ]);
  });

  test("D accepts verified, not_stated and not_applicable", () => {
    for (const status of ["verified", "not_stated", "not_applicable"] as const) {
      const result = evaluateFieldRules(RULES, {
        synthetic_alpha: "verified",
        synthetic_beta: status,
      });
      assert.equal(result.satisfied, true, status);
    }
  });

  test("a field with no status is treated as missing (rule 1: blank is missing)", () => {
    const result = evaluateFieldRules(RULES, {});
    assert.equal(result.satisfied, false);
    assert.deepEqual(result.violations, [
      { field: "synthetic_alpha", level: "R", status: "missing" },
      { field: "synthetic_beta", level: "D", status: "missing" },
    ]);
    assert.deepEqual(result.omittedOptionalFields, ["synthetic_gamma"]);
  });

  test("an unverified O field is omitted, not a violation", () => {
    for (const status of ["unverified", "missing", "not_stated", "not_applicable"] as const) {
      const result = evaluateFieldRules(RULES, {
        synthetic_alpha: "verified",
        synthetic_beta: "verified",
        synthetic_gamma: status,
      });
      assert.equal(result.satisfied, true, status);
      assert.deepEqual(result.omittedOptionalFields, ["synthetic_gamma"], status);
    }
  });

  test("statuses for fields without a rule are ignored", () => {
    const result = evaluateFieldRules(RULES, {
      synthetic_alpha: "verified",
      synthetic_beta: "verified",
      synthetic_gamma: "verified",
      synthetic_unruled: "missing",
    });
    assert.equal(result.satisfied, true);
  });

  test("an empty rule set is satisfied", () => {
    const result = evaluateFieldRules({}, { synthetic_alpha: "missing" });
    assert.equal(result.satisfied, true);
    assert.deepEqual(result.violations, []);
  });
});
