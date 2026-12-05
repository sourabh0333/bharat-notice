-- =============================================================================
-- Migration 0006: districts and issuing bodies (APP-P1D-05)
-- Run as: migrator.
--
-- Founder decisions, 2 December 2026 (both "Approve (Recommended)"); research
-- and sources in ../REFERENCE_LISTS_PROPOSAL.md:
--   * the 23 districts in force, named as each district's own website names
--     them. The five districts proposed in the State Budget 2026-27 are not
--     notified and are added by a later migration only once they are;
--   * 31 issuing bodies for the three launch categories (23 West Bengal,
--     8 central). More are added by migration as notices arrive.
-- Official domains are NOT loaded here: each is added by the founder after the
-- site's terms are read (architecture §13.6; founder decision "Add one by one").
-- "State-wide" and "all India" are not districts: they are expressed in a
-- version's where_applies field.
-- =============================================================================

BEGIN;

SET LOCAL search_path = app;

INSERT INTO app.district (code, name_en) VALUES
  ('alipurduar',                 'Alipurduar'),
  ('bankura',                    'Bankura'),
  ('birbhum',                    'Birbhum'),
  ('cooch_behar',                'Cooch Behar'),
  ('dakshin_dinajpur',           'Dakshin Dinajpur'),
  ('darjeeling',                 'Darjeeling'),
  ('hooghly',                    'Hooghly'),
  ('howrah',                     'Howrah'),
  ('jalpaiguri',                 'Jalpaiguri'),
  ('jhargram',                   'Jhargram'),
  ('kalimpong',                  'Kalimpong'),
  ('kolkata',                    'Kolkata'),
  ('malda',                      'Malda'),
  ('murshidabad',                'Murshidabad'),
  ('nadia',                      'Nadia'),
  ('north_twenty_four_parganas', 'North 24 Parganas'),
  ('paschim_bardhaman',          'Paschim Bardhaman'),
  ('paschim_medinipur',          'Paschim Medinipur'),
  ('purba_bardhaman',            'Purba Bardhaman'),
  ('purba_medinipur',            'Purba Medinipur'),
  ('purulia',                    'Purulia'),
  ('south_twenty_four_parganas', 'South 24 Parganas'),
  ('uttar_dinajpur',             'Uttar Dinajpur');

INSERT INTO app.issuing_body (name, jurisdiction) VALUES
  -- West Bengal: recruitment
  ('West Bengal Public Service Commission',                       'west_bengal'),
  ('West Bengal Central School Service Commission',               'west_bengal'),
  ('West Bengal Board of Primary Education',                      'west_bengal'),
  ('West Bengal College Service Commission',                      'west_bengal'),
  ('West Bengal Police Recruitment Board',                        'west_bengal'),
  ('Kolkata Police',                                              'west_bengal'),
  ('West Bengal Health Recruitment Board',                        'west_bengal'),
  ('Municipal Service Commission, West Bengal',                   'west_bengal'),
  -- West Bengal: departments running schemes and scholarships
  ('Women and Child Development and Social Welfare Department',   'west_bengal'),
  ('Finance Department',                                          'west_bengal'),
  ('Food and Supplies Department',                                'west_bengal'),
  ('Panchayats and Rural Development Department',                 'west_bengal'),
  ('Labour Department',                                           'west_bengal'),
  ('Agriculture Department',                                      'west_bengal'),
  ('Minority Affairs and Madrasah Education Department',          'west_bengal'),
  ('Backward Classes Welfare Department',                         'west_bengal'),
  ('Tribal Development Department',                               'west_bengal'),
  ('Higher Education Department',                                 'west_bengal'),
  ('School Education Department',                                 'west_bengal'),
  ('West Bengal Minorities'' Development and Finance Corporation', 'west_bengal'),
  -- West Bengal: education boards
  ('West Bengal Board of Secondary Education',                    'west_bengal'),
  ('West Bengal Council of Higher Secondary Education',           'west_bengal'),
  ('West Bengal Joint Entrance Examinations Board',               'west_bengal'),
  -- Central (Government of India)
  ('Union Public Service Commission',                             'central'),
  ('Staff Selection Commission',                                  'central'),
  ('Railway Recruitment Boards',                                  'central'),
  ('Institute of Banking Personnel Selection',                    'central'),
  ('Department of Posts',                                         'central'),
  ('National Testing Agency',                                     'central'),
  ('Ministry of Education',                                       'central'),
  ('Ministry of Rural Development',                               'central');

INSERT INTO app.schema_migration (name) VALUES ('0006_reference_lists');

COMMIT;
