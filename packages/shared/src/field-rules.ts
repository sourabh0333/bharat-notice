/**
 * Generic field-rule mechanism (category-independent).
 *
 * Source: TECHNICAL_ARCHITECTURE.md section 14.7 ("Five field statuses",
 * "Requirement levels") and spec section 6.2 (`field_status`).
 *
 * This module contains NO category rules. Which fields each category
 * requires (the R/D/O verification matrix) is category-specific business
 * logic, excluded until FD-9 (MVP-D2) is approved. Rule sets are passed in
 * by the caller.
 *
 * This is the database-independent counterpart of check 3 of the publish
 * function (V1.0 L2097). It lets the API give a usable message before the
 * database refuses (Layer 5, V1.0 L2108); it is not the enforcement itself.
 */

export const FIELD_STATUSES = [
  "verified",
  "not_stated",
  "not_applicable",
  "unverified",
  "missing",
] as const;

export type FieldStatus = (typeof FIELD_STATUSES)[number];

/**
 * R: a verified value is required; "not stated" and "not applicable" are not accepted.
 * D: a verified determination is required: verified, not stated, or not applicable.
 * O: optional; if not verified, the field is left out of the published notice.
 */
export const REQUIREMENT_LEVELS = ["R", "D", "O"] as const;

export type RequirementLevel = (typeof REQUIREMENT_LEVELS)[number];

/** Field name to requirement level. */
export type FieldRuleSet = Readonly<Record<string, RequirementLevel>>;

/** Field name to status. A field with no entry is "missing" (section 14.7 rule 1). */
export type FieldStatusMap = Readonly<Partial<Record<string, FieldStatus>>>;

export interface FieldRuleViolation {
  readonly field: string;
  readonly level: "R" | "D";
  readonly status: FieldStatus;
}

export interface FieldRuleEvaluation {
  /** True when every R and D field is resolved as its level requires. */
  readonly satisfied: boolean;
  /** R and D fields that block publication, sorted by field name. */
  readonly violations: readonly FieldRuleViolation[];
  /** O fields that are not verified and so are left out of the published notice, sorted. */
  readonly omittedOptionalFields: readonly string[];
}

const DETERMINATIONS: ReadonlySet<FieldStatus> = new Set<FieldStatus>([
  "verified",
  "not_stated",
  "not_applicable",
]);

export function isFieldStatus(value: string): value is FieldStatus {
  return (FIELD_STATUSES as readonly string[]).includes(value);
}

/**
 * Evaluates field statuses against a rule set.
 *
 * Fields that have a status but no rule are ignored here; whether such fields
 * are allowed is a question for the schema, not for this rule.
 */
export function evaluateFieldRules(
  rules: FieldRuleSet,
  statuses: FieldStatusMap,
): FieldRuleEvaluation {
  const violations: FieldRuleViolation[] = [];
  const omittedOptionalFields: string[] = [];

  for (const field of Object.keys(rules).sort()) {
    const level = rules[field];
    const status: FieldStatus = statuses[field] ?? "missing";

    if (level === "R") {
      if (status !== "verified") {
        violations.push({ field, level, status });
      }
    } else if (level === "D") {
      if (!DETERMINATIONS.has(status)) {
        violations.push({ field, level, status });
      }
    } else if (level === "O") {
      if (status !== "verified") {
        omittedOptionalFields.push(field);
      }
    }
  }

  return {
    satisfied: violations.length === 0,
    violations,
    omittedOptionalFields,
  };
}
