-- The first seed gave short slugs; the app's bundled photos and saved links use the full ones. A slug is only renamed here when the full one is not taken yet, so a second run changes nothing.

UPDATE "content"."trainers" AS t SET "slug" = m."new_slug"
FROM (VALUES
  ('cintra', 'antonio-cintra'),
  ('olascoaga', 'julio-olascoaga'),
  ('watson', 'doug-watson'),
  ('harmash', 'ahmad-bin-harmash'),
  ('hadhrami', 'ibrahim-al-hadhrami'),
  ('mehairbi', 'ahmed-al-mehairbi'),
  ('alaoui', 'tahnon-helal-alalawi'),
  ('watrigant', 'damien-de-watrigant'),
  ('monfort', 'francois-monfort'),
  ('reynier', 'jerome-reynier'),
  ('fourcy', 'thomas-fourcy'),
  ('demeaulte', 'xavier-thomas-demeaulte'),
  ('bietolini', 'gianluca-bietolini'),
  ('burke', 'karl-burke')
) AS m("old_slug", "new_slug")
WHERE t."slug" = m."old_slug"
  AND NOT EXISTS (SELECT 1 FROM "content"."trainers" x WHERE x."slug" = m."new_slug");--> statement-breakpoint

UPDATE "content"."wins" AS t SET "slug" = m."new_slug"
FROM (VALUES
  ('shadow', 'al-leith-shadow-arn-2026'),
  ('warrior', 'al-leith-warrior-the-ghaf-tree-stakes-2026'),
  ('ezz', 'ezz-al-leith-ebf-novice-stakes-2026'),
  ('mossoul', 'mossoul-al-asayl-maiden-2026'),
  ('majd', 'majd-al-leith-azizi-riviera-2026'),
  ('karama', 'karama-al-leith-prix-du-clos-guiot-2026'),
  ('spareo', 'spareo-prix-mushrae-2026'),
  ('yechance', 'miss-yechance-prix-de-l-abbaye-de-longchamp-2026'),
  ('laith-strasbourg', 'laith-prix-alsace-lait-prix-du-rhin-2026'),
  ('yechance-newbury', 'miss-yechance-dubai-international-airport-world-trophy-2026'),
  ('buraak', 'buraak-uae-president-cup-2026'),
  ('yechance-york', 'miss-yechance-irish-thoroughbred-marketing-handicap-2026'),
  ('thunder', 'al-leith-thunder-ess-maiden-cup-2026'),
  ('vercors', 'vercors-emaar-velocity-handicap-2026'),
  ('antrim', 'antrim-azizi-milan-handicap-2026'),
  ('yechance-dubai', 'miss-yechance-dp-world-express-handicap-2026'),
  ('al-laith-al-ain', 'al-laith-conditions-race-2026'),
  ('al-laith', 'al-laith-uae-breeders-cup-for-arabian-purebreds-2025'),
  ('antrim-newcastle', 'antrim-all-weather-handicap-2025'),
  ('rakaan', 'rakaan-2yo-maiden-stakes-daaeem-incentive-race-2025'),
  ('yechance-catterick', 'miss-yechance-ebf-restricted-novice-stakes-2025'),
  ('al-laith-2026', 'al-laith-uae-breeders-cup-for-arabian-purebreds-2026')
) AS m("old_slug", "new_slug")
WHERE t."slug" = m."old_slug"
  AND NOT EXISTS (SELECT 1 FROM "content"."wins" x WHERE x."slug" = m."new_slug");
