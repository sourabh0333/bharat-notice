// Database-independent unit tests (FD-3). Synthetic field names only.
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { findForbiddenFieldNames } from "../src/forbidden-fields.ts";

describe("findForbiddenFieldNames (S11, schema part)", () => {
  test("finds Aadhaar, bank, password and OTP names in common spellings", () => {
    const names = [
      "aadhaar_number",
      "aadharNo",
      "bank_account",
      "bankAccountNumber",
      "bank",
      "ifsc_code",
      "password_hash",
      "userPasswd",
      "otp",
      "otp_code",
      "loginOtp",
    ];
    const matched = findForbiddenFieldNames(names).map((m) => m.name);
    assert.deepEqual(matched, names);
  });

  test("does not flag ordinary notice field names", () => {
    const names = [
      "id",
      "notice_id",
      "reference_number",
      "issuing_body_id",
      "district_id",
      "closing_date",
      "application_link",
      "footprint",
      "embankment_project",
      "topic",
    ];
    assert.deepEqual(findForbiddenFieldNames(names), []);
  });

  test("reports the matched term", () => {
    assert.deepEqual(findForbiddenFieldNames(["citizen_aadhaar"]), [
      { name: "citizen_aadhaar", matched: "aadhaar" },
    ]);
    assert.deepEqual(findForbiddenFieldNames(["sms_otp"]), [
      { name: "sms_otp", matched: "otp" },
    ]);
  });
});
