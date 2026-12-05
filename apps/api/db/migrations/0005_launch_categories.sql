-- =============================================================================
-- Migration 0005: the three launch categories and their field rules
-- (architecture §14.7 verification matrix; FD-9 / MVP-D2)
-- Run as: migrator.
--
-- Founder decision, 2 December 2026 ("Approve (Recommended)"): each launch
-- category takes one column of the §14.7 matrix, the stricter one where a
-- category covers two:
--   jobs_recruitment        <- "Recruitment and jobs"
--   schemes_benefits        <- "Welfare schemes" (not "Health and public welfare")
--   scholarships_education  <- "Scholarships" (not "Admissions")
--
-- The matrix row "Bengali, Hindi and English versions, each verified" is not a
-- field status: app.publish_notice_version checks it directly for every
-- category, so it has no row here.
--
-- Field rules are changed only by a later reviewed migration (§14.7, last
-- paragraph); api has SELECT only on these tables (0004, row 20).
-- =============================================================================

BEGIN;

SET LOCAL search_path = app;

INSERT INTO app.category (code, label_en) VALUES
  ('jobs_recruitment',       'Jobs and recruitment'),
  ('schemes_benefits',       'Schemes and benefits'),
  ('scholarships_education', 'Scholarships and education');

-- One row per matrix field; columns are the three categories in the order above.
INSERT INTO app.category_field_rule (category_code, field_name, level)
SELECT c.code, m.field_name, m.levels[c.ord]::app.requirement_level
FROM (VALUES
  --  field_name                 jobs  schemes  scholarships     §14.7 row
  ('issuing_authority',      ARRAY['R', 'R', 'R']),  -- Official issuing authority
  ('source_url',             ARRAY['R', 'R', 'R']),  -- Original source URL on an official domain
  ('evidence_record',        ARRAY['R', 'R', 'R']),  -- Evidence record for the original notice or document
  ('reference_number',       ARRAY['D', 'D', 'D']),  -- Reference, memo or advertisement number
  ('publication_date',       ARRAY['D', 'D', 'D']),  -- Publication date of the notice
  ('application_start_date', ARRAY['D', 'D', 'D']),  -- Application start date
  ('application_end_date',   ARRAY['R', 'D', 'R']),  -- Application end date, or the date of the event
  ('eligibility',            ARRAY['R', 'R', 'R']),  -- Eligibility (who may apply or benefit)
  ('age_criteria',           ARRAY['D', 'D', 'D']),  -- Age criteria
  ('qualification',          ARRAY['R', 'D', 'R']),  -- Qualification required
  ('fees',                   ARRAY['D', 'D', 'D']),  -- Fees
  ('benefits',               ARRAY['D', 'R', 'R']),  -- Benefits or vacancies (posts, seats, amount, service)
  ('how_to_apply',           ARRAY['R', 'R', 'R']),  -- How to apply, and the official application link or place
  ('later_key_dates',        ARRAY['D', 'O', 'D']),  -- Later key dates (examination, interview, counselling, result)
  ('where_applies',          ARRAY['R', 'R', 'R']),  -- Where it applies (state-wide, or named districts and blocks)
  ('correction_info',        ARRAY['D', 'D', 'D']),  -- Correction or withdrawal information
  ('sensitive_data_check',   ARRAY['R', 'R', 'R'])   -- Check for sensitive personal data in the document
) AS m (field_name, levels)
CROSS JOIN (VALUES
  ('jobs_recruitment', 1),
  ('schemes_benefits', 2),
  ('scholarships_education', 3)
) AS c (code, ord);

INSERT INTO app.schema_migration (name) VALUES ('0005_launch_categories');

COMMIT;
