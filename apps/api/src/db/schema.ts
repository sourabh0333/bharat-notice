// Drizzle schema for the Bharat Notice database (founder decision FD-5).
//
// This file MIRRORS the hand-written SQL migrations in ../../db/migrations; it
// does not define them. The SQL is authoritative: Drizzle Kit is not approved,
// so nothing is ever generated or pushed from this file. It exists so the API
// can write typed queries. The role test "the Drizzle schema matches the
// database" compares every table and column here with the migrated database.
//
// Not repeated here (enforced only in SQL): CHECK constraints, the triggers and
// SECURITY DEFINER functions of 0002/0003, the privileges of 0004, and the
// composite foreign key notice(current_version_id, id) -> notice_version(id,
// notice_id) (I2), left out to avoid a circular type reference.
//
// Column modes: bigint ids as JavaScript numbers (ids stay far below 2^53);
// dates as 'YYYY-MM-DD' strings; timestamptz as Date.
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const app = pgSchema("app");

const id = () => bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity();
const ref = (name: string) => bigint(name, { mode: "number" });
const at = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

// ------------------------------------------------------------------ types ----

export const adminRole = app.enum("admin_role", ["owner", "editor", "verifier", "viewer"]);
export const noticeLifecycle = app.enum("notice_lifecycle", [
  "awaiting_review", "in_review", "awaiting_information", "awaiting_languages",
  "published", "update_pending", "withdrawn", "closed", "rejected", "expired_unverified",
]);
export const versionStatus = app.enum("version_status", ["draft", "published", "superseded"]);
export const language = app.enum("language", ["bn", "hi", "en"]);
export const languageStatus = app.enum("language_status", ["draft", "verified", "withheld"]);
export const fieldStatusValue = app.enum("field_status_value", [
  "verified", "not_stated", "not_applicable", "unverified", "missing",
]);
export const requirementLevel = app.enum("requirement_level", ["R", "D", "O"]);
export const evidenceForm = app.enum("evidence_form", ["stored", "reference_only"]);
export const verificationKind = app.enum("verification_kind", ["first_reading", "second_pass"]);
export const fieldGroup = app.enum("field_group", [
  "source", "issuer_reference", "dates", "eligibility", "fees_benefits", "application", "category_tags",
]);
export const itemKind = app.enum("item_kind", ["eligibility", "qualification", "document", "step", "benefit"]);
export const publicAccess = app.enum("public_access", ["public", "taken_down"]);
export const markerKind = app.enum("marker_kind", ["under_correction"]);

// ----------------------------------------------------------------- tables ----

export const schemaMigration = app.table("schema_migration", {
  name: text("name").primaryKey(),
  appliedAt: at("applied_at").notNull().defaultNow(),
});

export const adminUser = app.table("admin_user", {
  id: id(),
  email: text("email").notNull().unique(),
  displayName: text("display_name").notNull(),
  role: adminRole("role").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: at("created_at").notNull().defaultNow(),
});

export const category = app.table("category", {
  code: text("code").primaryKey(),
  labelEn: text("label_en").notNull(),
});

export const categoryFieldRule = app.table("category_field_rule", {
  categoryCode: text("category_code").notNull().references(() => category.code),
  fieldName: text("field_name").notNull(),
  level: requirementLevel("level").notNull(),
}, (t) => [primaryKey({ columns: [t.categoryCode, t.fieldName] })]);

export const issuingBody = app.table("issuing_body", {
  id: id(),
  name: text("name").notNull().unique(),
  jurisdiction: text("jurisdiction", { enum: ["west_bengal", "central"] }).notNull(),
  // Migration 0008: a district office belongs to a district and a parent department.
  districtCode: text("district_code").references(() => district.code),
  parentBodyId: ref("parent_body_id").references((): AnyPgColumn => issuingBody.id),
});

export const district = app.table("district", {
  code: text("code").primaryKey(),
  nameEn: text("name_en").notNull(),
});

export const officialDomain = app.table("official_domain", {
  domain: text("domain").primaryKey(),
  reuseLevel: smallint("reuse_level").notNull(),
  addedBy: ref("added_by").notNull().references(() => adminUser.id),
  addedAt: at("added_at").notNull().defaultNow(),
});

export const document = app.table("document", {
  id: id(),
  sha256: text("sha256").notNull().unique(),
  sizeBytes: ref("size_bytes").notNull(),
  pageCount: integer("page_count"),
  mediaType: text("media_type").notNull(),
  sourcePageUrl: text("source_page_url").notNull(),
  fileUrl: text("file_url"),
  retrievedAt: at("retrieved_at").notNull(),
  form: evidenceForm("form").notNull(),
  storageKey: text("storage_key"),
  createdBy: ref("created_by").notNull().references(() => adminUser.id),
  createdAt: at("created_at").notNull().defaultNow(),
});

export const notice = app.table("notice", {
  id: id(),
  categoryCode: text("category_code").notNull().references(() => category.code),
  lifecycle: noticeLifecycle("lifecycle").notNull().default("awaiting_review"),
  currentVersionId: ref("current_version_id"),
  publicAccess: publicAccess("public_access").notNull().default("public"),
  lastCheckedAt: at("last_checked_at"),
  createdBy: ref("created_by").notNull().references(() => adminUser.id),
  createdAt: at("created_at").notNull().defaultNow(),
});

export const noticeVersion = app.table("notice_version", {
  id: id(),
  noticeId: ref("notice_id").notNull().references(() => notice.id),
  versionNo: integer("version_no").notNull(),
  status: versionStatus("status").notNull().default("draft"),
  issuingBodyId: ref("issuing_body_id").references(() => issuingBody.id),
  sourceUrl: text("source_url"),
  referenceNumber: text("reference_number"),
  publicationDate: date("publication_date", { mode: "string" }),
  applicationStartDate: date("application_start_date", { mode: "string" }),
  applicationEndDate: date("application_end_date", { mode: "string" }),
  applyUrl: text("apply_url"),
  ageCriteria: jsonb("age_criteria"),
  fees: jsonb("fees"),
  benefits: jsonb("benefits"),
  laterKeyDates: jsonb("later_key_dates"),
  whereApplies: jsonb("where_applies"),
  correctionInfo: jsonb("correction_info"),
  categoryFields: jsonb("category_fields").notNull().default(sql`'{}'::jsonb`),
  isCorrectionByBharatNotice: boolean("is_correction_by_bharat_notice").notNull().default(false),
  changeReason: text("change_reason"),
  publishedAt: at("published_at"),
  publishedBy: ref("published_by").references(() => adminUser.id),
  createdBy: ref("created_by").notNull().references(() => adminUser.id),
  createdAt: at("created_at").notNull().defaultNow(),
  // Migration 0007: set only by app.abandon_correction.
  abandonedAt: at("abandoned_at"),
}, (t) => [
  unique().on(t.noticeId, t.versionNo),
  unique().on(t.id, t.noticeId),
  // I1: at most one published version per notice.
  uniqueIndex("notice_version_one_published").on(t.noticeId).where(sql`status = 'published'`),
  index("notice_version_notice").on(t.noticeId),
]);

export const noticeItem = app.table("notice_item", {
  id: id(),
  versionId: ref("version_id").notNull().references(() => noticeVersion.id),
  kind: itemKind("kind").notNull(),
  position: integer("position").notNull(),
  textBn: text("text_bn").notNull().default(""),
  textHi: text("text_hi").notNull().default(""),
  textEn: text("text_en").notNull().default(""),
}, (t) => [
  unique().on(t.versionId, t.kind, t.position),
  index("notice_item_version").on(t.versionId),
]);

export const noticeTranslation = app.table("notice_translation", {
  versionId: ref("version_id").notNull().references(() => noticeVersion.id),
  language: language("language").notNull(),
  title: text("title").notNull().default(""),
  summary: text("summary").notNull().default(""),
  details: text("details").notNull().default(""),
  searchKeywords: text("search_keywords").notNull().default(""),
  status: languageStatus("status").notNull().default("draft"),
}, (t) => [primaryKey({ columns: [t.versionId, t.language] })]);

export const fieldStatus = app.table("field_status", {
  versionId: ref("version_id").notNull().references(() => noticeVersion.id),
  fieldName: text("field_name").notNull(),
  status: fieldStatusValue("status").notNull(),
  note: text("note"),
  documentId: ref("document_id").references(() => document.id),
  setBy: ref("set_by").notNull().references(() => adminUser.id),
  setAt: at("set_at").notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.versionId, t.fieldName] })]);

export const noticeDocument = app.table("notice_document", {
  versionId: ref("version_id").notNull().references(() => noticeVersion.id),
  documentId: ref("document_id").notNull().references(() => document.id),
}, (t) => [primaryKey({ columns: [t.versionId, t.documentId] })]);

export const verificationRecord = app.table("verification_record", {
  id: id(),
  versionId: ref("version_id").notNull().references(() => noticeVersion.id),
  kind: verificationKind("kind").notNull(),
  fieldGroup: fieldGroup("field_group"),
  documentId: ref("document_id").notNull().references(() => document.id),
  verifiedBy: ref("verified_by").notNull().references(() => adminUser.id),
  verifiedAt: at("verified_at").notNull().defaultNow(),
  note: text("note"),
}, (t) => [index("verification_record_version").on(t.versionId)]);

export const languageVerificationRecord = app.table("language_verification_record", {
  id: id(),
  versionId: ref("version_id").notNull().references(() => noticeVersion.id),
  language: language("language").notNull(),
  referenceLanguage: language("reference_language").notNull(),
  textHash: text("text_hash").notNull(),
  verifiedBy: ref("verified_by").notNull().references(() => adminUser.id),
  verifiedAt: at("verified_at").notNull().defaultNow(),
}, (t) => [index("language_verification_record_version").on(t.versionId, t.language)]);

export const noticeMarker = app.table("notice_marker", {
  id: id(),
  noticeId: ref("notice_id").notNull().references(() => notice.id),
  kind: markerKind("kind").notNull(),
  reason: text("reason").notNull(),
  setBy: ref("set_by").notNull().references(() => adminUser.id),
  setAt: at("set_at").notNull().defaultNow(),
  clearedBy: ref("cleared_by").references(() => adminUser.id),
  clearedAt: at("cleared_at"),
}, (t) => [uniqueIndex("notice_marker_one_active").on(t.noticeId, t.kind).where(sql`cleared_at IS NULL`)]);

export const recheckRecord = app.table("recheck_record", {
  id: id(),
  noticeId: ref("notice_id").notNull().references(() => notice.id),
  versionId: ref("version_id").notNull().references(() => noticeVersion.id),
  sourceUrlVisited: text("source_url_visited").notNull(),
  documentSha256: text("document_sha256"),
  snapshotRef: text("snapshot_ref"),
  outcome: text("outcome", { enum: ["unchanged", "changed", "source_gone"] }).notNull(),
  note: text("note"),
  checkedBy: ref("checked_by").notNull().references(() => adminUser.id),
  checkedAt: at("checked_at").notNull().defaultNow(),
});

export const auditLog = app.table("audit_log", {
  id: id(),
  at: at("at").notNull().defaultNow(),
  adminId: ref("admin_id").references(() => adminUser.id),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: ref("entity_id"),
  details: jsonb("details").notNull().default(sql`'{}'::jsonb`),
  requestId: text("request_id"),
}, (t) => [index("audit_log_entity").on(t.entity, t.entityId)]);

// Migration 0009: idempotency keys for admin mutations (MVP spec S12).
export const idempotencyKey = app.table("idempotency_key", {
  key: text("key").notNull(),
  adminId: ref("admin_id").notNull().references(() => adminUser.id),
  method: text("method").notNull(),
  path: text("path").notNull(),
  requestHash: text("request_hash").notNull(),
  responseStatus: integer("response_status").notNull(),
  responseBody: jsonb("response_body").notNull(),
  createdAt: at("created_at").notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.adminId, t.key] })]);

/** Every table, in migration order. */
export const tables = {
  schemaMigration, adminUser, category, categoryFieldRule, issuingBody, district, officialDomain,
  document, notice, noticeVersion, noticeItem, noticeTranslation, fieldStatus, noticeDocument,
  verificationRecord, languageVerificationRecord, noticeMarker, recheckRecord, auditLog, idempotencyKey,
};
