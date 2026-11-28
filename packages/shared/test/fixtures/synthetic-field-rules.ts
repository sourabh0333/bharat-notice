/**
 * SYNTHETIC TEST-ONLY FIXTURE.
 *
 * FD-3: the generic rule mechanism may be tested only in
 * database-independent tests against a clearly labelled synthetic test-only
 * fixture that is not derived from any candidate category and is never
 * seeded.
 *
 * The field names below are invented placeholders. They do not correspond to
 * any category, any field in the verification matrix, or any real notice.
 * This file must never be imported by application code, seed data or
 * migrations.
 */
import type { FieldRuleSet } from "../../src/field-rules.ts";

export const SYNTHETIC_TEST_ONLY_RULES: FieldRuleSet = {
  synthetic_alpha: "R",
  synthetic_beta: "D",
  synthetic_gamma: "O",
};
