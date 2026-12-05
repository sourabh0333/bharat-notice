// Fixed phrases (FD-10 / MVP-D3) and date and amount formatting.
// Database-independent; synthetic values only.
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { LANGUAGES } from "../src/languages.ts";
import {
  formatDate,
  formatRupees,
  MONTHS,
  phrase,
  PHRASES,
  PHRASES_VERIFIED,
  PHRASES_VERSION,
  placeholdersOf,
  type PhraseKey,
} from "../src/phrases.ts";

const KEYS = Object.keys(PHRASES) as PhraseKey[];
const BENGALI = /[ঀ-৿]/;
// U+0964 and U+0965 (danda, double danda) sit in the Devanagari block but are
// the standard full stops of Bengali as well, so they are not counted here.
const DEVANAGARI = /[ऀ-ॣ०-ॿ]/;
const LATIN_LETTER = /[A-Za-z]/;

function throws(fn: () => unknown): boolean {
  try {
    fn();
  } catch {
    return true;
  }
  return false;
}

describe("the phrase set", () => {
  test("has a version and every phrase has non-empty Bengali, Hindi and English text", () => {
    assert.equal(PHRASES_VERSION, "phrases-v1");
    for (const key of KEYS) {
      for (const language of LANGUAGES) {
        assert.equal(PHRASES[key][language].trim().length > 0, true, `${key} ${language}`);
      }
    }
  });

  test("each language is written in its own script (no swapped or untranslated text)", () => {
    for (const key of KEYS) {
      const { bn, hi, en } = PHRASES[key];
      const strip = (text: string): string => text.replace(/\{[a-z]+\}/g, "");
      assert.equal(BENGALI.test(strip(bn)) && !DEVANAGARI.test(bn) && !LATIN_LETTER.test(strip(bn)), true, `${key} bn`);
      assert.equal(DEVANAGARI.test(strip(hi)) && !BENGALI.test(hi) && !LATIN_LETTER.test(strip(hi)), true, `${key} hi`);
      assert.equal(!BENGALI.test(en) && !DEVANAGARI.test(en), true, `${key} en`);
    }
  });

  test("the three languages of a phrase use exactly the same placeholders", () => {
    for (const key of KEYS) {
      const en = placeholdersOf(PHRASES[key].en);
      assert.deepEqual(placeholdersOf(PHRASES[key].bn), en, `${key} bn`);
      assert.deepEqual(placeholdersOf(PHRASES[key].hi), en, `${key} hi`);
    }
  });

  test("no fact is typed into a phrase: no digits, except in district proper names", () => {
    for (const key of KEYS) {
      if (key.startsWith("district.")) continue;
      for (const language of LANGUAGES) {
        assert.equal(/[0-9০-৯०-९]/.test(PHRASES[key][language]), false, `${key} ${language}`);
      }
    }
  });

  test("Bengali uses no Bengali digits anywhere (founder decision: international digits everywhere)", () => {
    for (const key of KEYS) assert.equal(/[০-৯]/.test(PHRASES[key].bn), false, key);
    for (const name of MONTHS.bn) assert.equal(/[০-৯]/.test(name), false, name);
  });

  test("covers every launch category and the 23 districts", () => {
    const categories = KEYS.filter((k) => k.startsWith("category.")).map((k) => k.slice("category.".length)).sort();
    assert.deepEqual(categories, ["jobs_recruitment", "schemes_benefits", "scholarships_education"]);
    assert.equal(KEYS.filter((k) => k.startsWith("district.")).length, 23);
  });

  test("phrases-v1 is verified by the founder in all three languages (5 Dec 2026)", () => {
    const verified = { by: "founder", on: "2026-12-05" };
    assert.deepEqual(PHRASES_VERIFIED, { bn: verified, hi: verified, en: verified });
  });
});

describe("phrase()", () => {
  test("fills placeholders with rendered facts", () => {
    assert.equal(phrase("state.closed", "en", { date: formatDate("2026-12-31", "en") }), "Closed on 31 December 2026");
    assert.equal(phrase("state.closed", "hi", { date: formatDate("2026-12-31", "hi") }), "31 दिसंबर 2026 को बंद हुआ");
    assert.equal(phrase("state.closed", "bn", { date: formatDate("2026-12-31", "bn") }), "31 ডিসেম্বর 2026 তারিখে বন্ধ হয়েছে");
    assert.equal(phrase("status.not_stated", "en"), "Not stated in the official notice");
  });

  test("refuses a missing value or an unknown placeholder, so a fact cannot silently disappear", () => {
    assert.equal(throws(() => phrase("state.closed", "en")), true);
    assert.equal(throws(() => phrase("state.withdrawn", "en", { date: "1 May 2026" })), true);
    assert.equal(throws(() => phrase("status.not_applicable", "en", { date: "x" })), true);
  });
});

describe("formatDate()", () => {
  test("renders day, month name and year with international digits in each language", () => {
    assert.equal(formatDate("2026-01-05", "en"), "5 January 2026");
    assert.equal(formatDate("2026-02-28", "hi"), "28 फरवरी 2026");
    assert.equal(formatDate("2026-08-15", "bn"), "15 আগস্ট 2026");
  });

  test("has twelve month names in each language", () => {
    for (const language of LANGUAGES) assert.equal(MONTHS[language].length, 12, language);
  });

  test("refuses anything that is not a real calendar date", () => {
    for (const bad of ["2026-02-30", "2026-13-01", "31/12/2026", "2026-1-5", ""]) {
      assert.equal(throws(() => formatDate(bad, "en")), true, bad);
    }
    assert.equal(formatDate("2028-02-29", "en"), "29 February 2028");
  });
});

describe("formatRupees()", () => {
  test("uses Indian grouping and international digits", () => {
    assert.equal(formatRupees(0), "₹0");
    assert.equal(formatRupees(150), "₹150");
    assert.equal(formatRupees(1500), "₹1,500");
    assert.equal(formatRupees(100000), "₹1,00,000");
    assert.equal(formatRupees(12345678), "₹1,23,45,678");
    assert.equal(formatRupees(250.5), "₹250.50");
  });

  test("refuses negative, non-finite or over-precise amounts", () => {
    for (const bad of [-1, Number.NaN, Number.POSITIVE_INFINITY, 10.005]) {
      assert.equal(throws(() => formatRupees(bad)), true, String(bad));
    }
  });
});
