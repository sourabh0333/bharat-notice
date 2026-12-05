-- =============================================================================
-- Migration 0008: district issuing offices and two missing departments
-- Run as: migrator.
--
-- Founder decision, 5 December 2026 ("District offices as entries
-- (Recommended)"): "Citizens see the exact issuing office (e.g. 'CMOH,
-- Bankura'); the database knows its district and department." The two missing
-- departments are added now; further district offices are added by migration
-- as notices from them arrive. Source: golden-set findings (docs/golden-set).
-- =============================================================================

BEGIN;

SET LOCAL search_path = app;

-- A district office belongs to one district and to its parent department.
ALTER TABLE app.issuing_body ADD COLUMN district_code text REFERENCES app.district (code);
ALTER TABLE app.issuing_body ADD COLUMN parent_body_id bigint REFERENCES app.issuing_body (id);
ALTER TABLE app.issuing_body ADD CONSTRAINT issuing_body_office_shape CHECK (
  (district_code IS NULL OR (parent_body_id IS NOT NULL AND jurisdiction = 'west_bengal'))
  AND (parent_body_id IS NULL OR parent_body_id <> id));

INSERT INTO app.issuing_body (name, jurisdiction) VALUES
  ('Information and Cultural Affairs Department', 'west_bengal'),
  ('Health and Family Welfare Department',        'west_bengal');

-- District offices seen in the golden set. The Bankura welfare office serves
-- both Backward Classes Welfare and Tribal Development; its parent is the
-- department named first in its title.
INSERT INTO app.issuing_body (name, jurisdiction, district_code, parent_body_id)
SELECT o.name, 'west_bengal', o.district, p.id
FROM (VALUES
  ('Project Officer-cum-District Welfare Officer, Backward Classes Welfare and Tribal Development, Bankura', 'bankura', 'Backward Classes Welfare Department'),
  ('Chief Medical Officer of Health, Bankura', 'bankura', 'Health and Family Welfare Department')
) AS o (name, district, parent)
JOIN app.issuing_body p ON p.name = o.parent;

INSERT INTO app.schema_migration (name) VALUES ('0008_issuing_offices');

COMMIT;
