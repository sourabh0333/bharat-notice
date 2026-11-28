/**
 * S11 (schema part): no Aadhaar, bank, password or OTP fields anywhere.
 *
 * Sources: spec section 9.1 S11; TECHNICAL_ARCHITECTURE.md L1652 ("No
 * columns for Aadhaar, bank details, passwords or OTPs").
 *
 * This is a name-based guard intended to be run over every column and JSON
 * field name in the schema once the schema exists. It catches the obvious
 * names. It cannot prove absence: a column named, for example, `acct_no`
 * would not be caught. Review of the schema remains necessary.
 *
 * The personal-data inspection step at intake (the other half of S11) is a
 * Phase 2 workflow and is not covered here.
 */

export interface ForbiddenFieldMatch {
  readonly name: string;
  readonly matched: string;
}

/**
 * Terms matched anywhere in the name once it is lower-cased and stripped of
 * separators. Spelling variants of Aadhaar are included; IFSC (Indian bank
 * branch code) is included as a bank detail.
 */
const FORBIDDEN_SUBSTRINGS: readonly string[] = [
  "aadhaar",
  "aadhar",
  "password",
  "passwd",
  "ifsc",
  "bankaccount",
  "bankdetail",
];

/**
 * Short terms matched only as whole words, to avoid false matches inside
 * unrelated words.
 */
const FORBIDDEN_WORDS: readonly string[] = ["bank", "otp"];

function words(name: string): string[] {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0);
}

export function findForbiddenFieldNames(
  names: Iterable<string>,
): ForbiddenFieldMatch[] {
  const matches: ForbiddenFieldMatch[] = [];

  for (const name of names) {
    const compact = name.toLowerCase().replace(/[^a-z0-9]/g, "");
    const substring = FORBIDDEN_SUBSTRINGS.find((term) => compact.includes(term));
    if (substring !== undefined) {
      matches.push({ name, matched: substring });
      continue;
    }
    const nameWords = words(name);
    const word = FORBIDDEN_WORDS.find((term) => nameWords.includes(term));
    if (word !== undefined) {
      matches.push({ name, matched: word });
    }
  }

  return matches;
}
