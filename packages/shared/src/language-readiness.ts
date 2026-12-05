/**
 * Language-readiness rule.
 *
 * Source: TECHNICAL_ARCHITECTURE.md section 14.4 and check 5 of the publish
 * function (L2099): each required language version has the status
 * "verified", has a language verification record, and the hash stored in
 * that record matches the text being published.
 *
 * NOT defined here, on purpose:
 *   * What the hash covers and how the text is canonicalised before hashing.
 *     PUB-2 proposes that it covers "the facts, the template version and any
 *     prose"; the template version is excluded until FD-10 (MVP-D3). This
 *     module only compares hashes supplied by the caller.
 *   * Who may verify a language (D36 / MVP-D7: decided 2 December 2026, the
 *     founder verifies all three; not a rule this module checks).
 *
 * This is the database-independent counterpart of check 5. It is not the
 * enforcement itself, which belongs to the publish function.
 */

import { REQUIRED_PUBLICATION_LANGUAGES, type Language } from "./languages.ts";

/**
 * Stored per-language statuses (founder decision, 2 December 2026,
 * docs/FOUNDER_DECISIONS.md section 4): the three statuses that both the MVP
 * specification (section 6.2) and the architecture (section 14.4) share.
 *   * "Missing" is not a status: a language with no text has no state at all
 *     (an absent entry here).
 *   * "Awaiting review" is not stored: the dashboard shows it for a submitted
 *     draft.
 */
export const LANGUAGE_STATUSES = ["draft", "verified", "withheld"] as const;

export type LanguageStatus = (typeof LANGUAGE_STATUSES)[number];

export interface LanguageVersionState {
  readonly status: LanguageStatus;
  /** Hash of the text that would be published now; null if there is no text. */
  readonly currentTextHash: string | null;
  /** Hash stored in the language verification record; null if there is no record. */
  readonly verificationRecordTextHash: string | null;
}

export type LanguageReadinessInput = Readonly<
  Partial<Record<Language, LanguageVersionState>>
>;

export type LanguageReadinessReason =
  | "not_present"
  | "not_verified"
  | "no_verification_record"
  | "hash_mismatch";

export interface LanguageReadinessProblem {
  readonly language: Language;
  readonly reason: LanguageReadinessReason;
}

export interface LanguageReadinessEvaluation {
  readonly ready: boolean;
  /** One problem per language at most, in the order of the required list. */
  readonly problems: readonly LanguageReadinessProblem[];
}

export function evaluateLanguageReadiness(
  input: LanguageReadinessInput,
  required: readonly Language[] = REQUIRED_PUBLICATION_LANGUAGES,
): LanguageReadinessEvaluation {
  const problems: LanguageReadinessProblem[] = [];

  for (const language of required) {
    const state = input[language];
    if (state === undefined) {
      problems.push({ language, reason: "not_present" });
    } else if (state.status !== "verified") {
      problems.push({ language, reason: "not_verified" });
    } else if (state.verificationRecordTextHash === null) {
      problems.push({ language, reason: "no_verification_record" });
    } else if (
      state.currentTextHash === null ||
      state.currentTextHash !== state.verificationRecordTextHash
    ) {
      problems.push({ language, reason: "hash_mismatch" });
    }
  }

  return { ready: problems.length === 0, problems };
}
