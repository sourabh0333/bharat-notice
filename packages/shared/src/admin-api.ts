/**
 * Request bodies of the admin API (Phase 2), shared by the API and the
 * dashboard. The database stays the authority: these schemas reject obviously
 * wrong input early; the database's own checks, guards and functions decide.
 */
import { z } from "zod";
import { findForbiddenFieldNames } from "./forbidden-fields.ts";

export const ADMIN_ROLES = ["owner", "editor", "verifier", "viewer"] as const;
export const FIELD_STATUS_VALUES = ["verified", "not_stated", "not_applicable", "unverified"] as const;
export const FIELD_GROUPS = ["source", "issuer_reference", "dates", "eligibility", "fees_benefits", "application", "category_tags"] as const;
export const ITEM_KINDS = ["eligibility", "qualification", "document", "step", "benefit"] as const;
export const LIFECYCLE_TARGETS = ["in_review", "awaiting_languages", "awaiting_information", "rejected", "expired_unverified", "withdrawn", "closed"] as const;
export const LANGUAGE_CODES = ["bn", "hi", "en"] as const;

const httpsUrl = z.url({ protocol: /^https$/, hostname: /^[a-z0-9.-]+$/ }).max(2000);
const isoDate = z.iso.date();
const text = (max: number) => z.string().trim().min(1).max(max);
const id = z.coerce.number().int().positive();

/** JSON facts must not carry personal-data field names (S11, JSON part). */
const factJson = z.json().refine((value) => findForbiddenFieldNames(jsonKeys(value)).length === 0, {
  message: "contains a field name that is not allowed (Aadhaar, bank, password or OTP)",
});

export function jsonKeys(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(jsonKeys);
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([key, inner]) => [key, ...jsonKeys(inner)]);
  }
  return [];
}

export const createNoticeBody = z.strictObject({ category_code: z.string().regex(/^[a-z][a-z_]*$/) });

export const versionFactsBody = z.strictObject({
  issuing_body_id: id.nullable().optional(),
  source_url: httpsUrl.nullable().optional(),
  reference_number: z.string().trim().max(200).nullable().optional(),
  publication_date: isoDate.nullable().optional(),
  application_start_date: isoDate.nullable().optional(),
  application_end_date: isoDate.nullable().optional(),
  apply_url: httpsUrl.nullable().optional(),
  age_criteria: factJson.nullable().optional(),
  fees: factJson.nullable().optional(),
  benefits: factJson.nullable().optional(),
  later_key_dates: factJson.nullable().optional(),
  where_applies: factJson.nullable().optional(),
  correction_info: factJson.nullable().optional(),
  category_fields: factJson.optional(),
  /** Owner only: accept a link outside the official-domain list, with a recorded reason (S8). */
  url_override_reason: text(500).optional(),
}).refine((b) => Object.keys(b).some((k) => k !== "url_override_reason"), { message: "no fact to change" });

export const fieldStatusBody = z.strictObject({
  status: z.enum(FIELD_STATUS_VALUES),
  note: z.string().trim().max(1000).nullable().optional(),
  document_id: id.nullable().optional(),
}).refine((b) => !(b.status === "not_stated" || b.status === "not_applicable") || (b.note ?? "").length > 0, {
  message: "'not stated' and 'not applicable' need a note",
});

export const translationBody = z.strictObject({
  title: z.string().max(300),
  summary: z.string().max(2000),
  details: z.string().max(20000),
  search_keywords: z.string().max(1000),
});

export const itemBody = z.strictObject({
  kind: z.enum(ITEM_KINDS),
  position: z.number().int().min(1).max(200),
  text_bn: z.string().max(2000),
  text_hi: z.string().max(2000),
  text_en: z.string().max(2000),
});

export const itemUpdateBody = itemBody.partial().refine((b) => Object.keys(b).length > 0, { message: "nothing to change" });

export const linkDocumentBody = z.strictObject({ document_id: id });

export const referenceDocumentBody = z.strictObject({
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  size_bytes: z.number().int().positive(),
  page_count: z.number().int().min(0).nullable().optional(),
  source_page_url: httpsUrl,
  file_url: httpsUrl.nullable().optional(),
  retrieved_at: z.iso.datetime({ offset: true }).or(isoDate),
  url_override_reason: text(500).optional(),
});

export const uploadFields = z.strictObject({
  source_page_url: httpsUrl,
  file_url: httpsUrl.optional(),
  retrieved_at: z.iso.datetime({ offset: true }).or(isoDate),
  page_count: z.coerce.number().int().min(0).optional(),
  url_override_reason: text(500).optional(),
});

export const readingBody = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("first_reading"), field_group: z.enum(FIELD_GROUPS), document_id: id, note: z.string().max(1000).optional() }),
  z.strictObject({ kind: z.literal("second_pass"), document_id: id, note: z.string().max(1000).optional() }),
]);

export const verifyLanguageBody = z.strictObject({ reference_language: z.enum(LANGUAGE_CODES) });

export const transitionBody = z.strictObject({ to: z.enum(LIFECYCLE_TARGETS), reason: z.string().trim().max(1000).optional() });

export const correctionBody = z.strictObject({ reason: text(1000), by_bharat_notice: z.boolean() });

export const abandonBody = z.strictObject({ reason: text(1000) });

export const officialDomainBody = z.strictObject({
  domain: z.string().regex(/^[a-z0-9.-]+$/).max(253),
  reuse_level: z.union([z.literal(0), z.literal(1), z.literal(2)]),
});

export const createAdminBody = z.strictObject({
  email: z.email().transform((e) => e.toLowerCase()),
  display_name: text(200),
  role: z.enum(ADMIN_ROLES),
});

export const updateAdminBody = z.strictObject({ role: z.enum(ADMIN_ROLES), active: z.boolean() });
