-- The seed only adds missing rows, so filled databases would keep the old Arabic of the first content. A row changes only where it still holds the old seed text, so the admin’s edits stay.

UPDATE "content"."trainers" AS t SET "bio_ar" = m."new_text"
FROM (VALUES
  ('karl-burke', 'يدرّب Miss Yechance، الفائزة بسباق Prix de l''Abbaye de Longchamp (المجموعة الأولى) وسباق World Trophy (المجموعة الثالثة) عام 2026.', 'يدرّب Miss Yechance، الفائزة بسباق Prix de l''Abbaye de Longchamp (الفئة الأولى) وسباق World Trophy (الفئة الثالثة) عام 2026.'),
  ('antonio-cintra', 'يشارك خوليو أولاسكواغا في تدريب Vercors، الفائز بسباق Emaar Velocity Handicap في ميدان في مارس 2026.', 'يدرّب بالشراكة مع خوليو أولاسكواغا الحصان Vercors، الفائز بسباق Emaar Velocity Handicap في ميدان في مارس 2026.'),
  ('julio-olascoaga', 'يشارك أنطونيو سينترا في تدريب Vercors، الفائز بسباق Emaar Velocity Handicap في ميدان في مارس 2026.', 'يدرّب بالشراكة مع أنطونيو سينترا الحصان Vercors، الفائز بسباق Emaar Velocity Handicap في ميدان في مارس 2026.'),
  ('ahmad-bin-harmash', 'مقرّه في Al Aasfa Racing Stables.', 'مقرّه في إسطبلات العاصفة.'),
  -- A database filled before 24 December 2026 still holds these shorter bios, so their Arabic is corrected to match the shorter English beside it.
  ('antonio-cintra', 'يشارك خوليو أولاسكواغا في التدريب.', 'يدرّب بالشراكة مع خوليو أولاسكواغا.'),
  ('julio-olascoaga', 'يشارك أنطونيو سينترا في التدريب.', 'يدرّب بالشراكة مع أنطونيو سينترا.')
) AS m("slug", "old_text", "new_text")
WHERE t."slug" = m."slug" AND t."bio_ar" = m."old_text";--> statement-breakpoint

UPDATE "content"."trainers" AS t SET "full_name_ar" = m."new_text"
FROM (VALUES
  ('ahmed-al-mehairbi', 'أحمد المهيربي', 'أحمد المحيربي')
) AS m("slug", "old_text", "new_text")
WHERE t."slug" = m."slug" AND t."full_name_ar" = m."old_text";--> statement-breakpoint

UPDATE "content"."wins" AS t SET "category_ar" = m."new_text"
FROM (VALUES
  ('miss-yechance-ebf-restricted-novice-stakes-2025', 'سباق المبتدئين · المملكة المتحدة', 'خيول مبتدئة · المملكة المتحدة'),
  ('rakaan-2yo-maiden-stakes-daaeem-incentive-race-2025', 'سباق المبتدئين · الإمارات', 'خيول مبتدئة · الإمارات'),
  ('antrim-all-weather-handicap-2025', 'هاندكاب · المملكة المتحدة', 'سباق تكافؤ · المملكة المتحدة'),
  ('miss-yechance-dp-world-express-handicap-2026', 'هاندكاب · الإمارات', 'سباق تكافؤ · الإمارات'),
  ('antrim-azizi-milan-handicap-2026', 'هاندكاب · الإمارات', 'سباق تكافؤ · الإمارات'),
  ('vercors-emaar-velocity-handicap-2026', 'هاندكاب · الإمارات', 'سباق تكافؤ · الإمارات'),
  ('al-leith-thunder-ess-maiden-cup-2026', 'كأس المبتدئين · الإمارات', 'كأس الخيول المبتدئة · الإمارات'),
  ('miss-yechance-irish-thoroughbred-marketing-handicap-2026', 'هاندكاب · المملكة المتحدة', 'سباق تكافؤ · المملكة المتحدة'),
  ('buraak-uae-president-cup-2026', 'المجموعة الثالثة · المغرب', 'الفئة الثالثة · المغرب'),
  ('miss-yechance-dubai-international-airport-world-trophy-2026', 'المجموعة الثالثة · المملكة المتحدة', 'الفئة الثالثة · المملكة المتحدة'),
  ('miss-yechance-prix-de-l-abbaye-de-longchamp-2026', 'المجموعة الأولى · فرنسا', 'الفئة الأولى · فرنسا'),
  ('spareo-prix-mushrae-2026', 'المجموعة الثالثة · فرنسا', 'الفئة الثالثة · فرنسا'),
  ('karama-al-leith-prix-du-clos-guiot-2026', 'سباق مبتدئين · فرنسا', 'خيول مبتدئة · فرنسا'),
  ('majd-al-leith-azizi-riviera-2026', 'سباق مبتدئين · الإمارات', 'خيول مبتدئة · الإمارات'),
  ('mossoul-al-asayl-maiden-2026', 'سباق مبتدئين · الإمارات', 'خيول مبتدئة · الإمارات'),
  ('ezz-al-leith-ebf-novice-stakes-2026', 'سباق المبتدئين · المملكة المتحدة', 'خيول مبتدئة · المملكة المتحدة'),
  ('al-leith-warrior-the-ghaf-tree-stakes-2026', 'سباق مبتدئين · الإمارات', 'خيول مبتدئة · الإمارات'),
  ('al-leith-shadow-arn-2026', 'سباق مبتدئين · الإمارات', 'خيول مبتدئة · الإمارات')
) AS m("slug", "old_text", "new_text")
WHERE t."slug" = m."slug" AND t."category_ar" = m."old_text";--> statement-breakpoint

UPDATE "content"."wins" AS t SET "distance_ar" = m."new_text"
FROM (VALUES
  ('miss-yechance-ebf-restricted-novice-stakes-2025', '5 فيرلنغ', '5 فرلنغ'),
  ('antrim-azizi-milan-handicap-2026', 'ميل و3 فيرلنغ', 'ميل و3 فرلنغ'),
  ('miss-yechance-irish-thoroughbred-marketing-handicap-2026', '5 فيرلنغ', '5 فرلنغ'),
  ('miss-yechance-dubai-international-airport-world-trophy-2026', '5 فيرلنغ', '5 فرلنغ'),
  ('ezz-al-leith-ebf-novice-stakes-2026', '7 فيرلنغ و14 ياردة', '7 فرلنغ و14 ياردة')
) AS m("slug", "old_text", "new_text")
WHERE t."slug" = m."slug" AND t."distance_ar" = m."old_text";--> statement-breakpoint

UPDATE "content"."wins" AS t SET "report_ar" = m."new_text"
FROM (VALUES
  ('miss-yechance-ebf-restricted-novice-stakes-2025', 'تصدّرت من البداية للنهاية. أول فوز لها بألوان نادي Al Leith Racing.', 'تصدّرت من البداية للنهاية. أول فوز لها بألوان Al Leith Racing Club.'),
  ('miss-yechance-dp-world-express-handicap-2026', 'الليلة الافتتاحية لكرنفال دبي للسباقات.', 'الليلة الافتتاحية لكرنفال سباقات دبي.'),
  ('antrim-azizi-milan-handicap-2026', 'خلال كرنفال دبي للسباقات.', 'خلال كرنفال سباقات دبي.'),
  ('miss-yechance-irish-thoroughbred-marketing-handicap-2026', 'هاندكاب التراث من الفئة الثانية.', 'سباق تكافؤ تراثي من الدرجة الثانية.'),
  ('miss-yechance-dubai-international-airport-world-trophy-2026', 'أول فوز في سباقات المجموعات للفارس جاك نيكولز.', 'أول فوز في سباقات الفئات للفارس جاك نيكولز.'),
  ('miss-yechance-prix-de-l-abbaye-de-longchamp-2026', 'حجزت مكانًا في سباق Breeders'' Cup Turf Sprint. أول فوز في المجموعة الأولى للفارس جاك نيكولز.', 'حجزت مكانًا في سباق Breeders'' Cup Turf Sprint. أول فوز في الفئة الأولى للفارس جاك نيكولز.'),
  ('spareo-prix-mushrae-2026', 'للمهور والخصيان من الخيول العربية الأصيلة بعمر ثلاث سنوات.', 'للمهور والجياد المخصية من الخيول العربية الأصيلة بعمر ثلاث سنوات.'),
  ('karama-al-leith-prix-du-clos-guiot-2026', 'فوزها الأول، في مشاركتها العاشرة، في سباق مبتدئين للخيول بعمر ثلاث سنوات.', 'فوزها الأول، في مشاركتها العاشرة، في سباق للخيول المبتدئة بعمر ثلاث سنوات.'),
  ('majd-al-leith-azizi-riviera-2026', 'فاز في مشاركته الأولى، في سباق مبتدئين للخيول بعمر سنتين. من إنتاج مزرعة كاليبرن في الولايات المتحدة.', 'فاز في مشاركته الأولى، في سباق للخيول المبتدئة بعمر سنتين. من إنتاج مزرعة كاليبرن في الولايات المتحدة.'),
  ('mossoul-al-asayl-maiden-2026', 'فوزه الأول، في مشاركته الثانية، في سباق مبتدئين.', 'فوزه الأول، في مشاركته الثانية، في سباق للخيول المبتدئة.'),
  ('ezz-al-leith-ebf-novice-stakes-2026', 'فاز في مشاركته الأولى، في سباق مبتدئين للخيول بعمر سنتين.', 'فاز في مشاركته الأولى، في سباق للخيول المبتدئة بعمر سنتين.'),
  ('al-leith-warrior-the-ghaf-tree-stakes-2026', 'فاز في مشاركته الأولى، في سباق مبتدئين.', 'فاز في مشاركته الأولى، في سباق للخيول المبتدئة.'),
  ('al-leith-shadow-arn-2026', 'الشوط الأول، سباق مبتدئين للخيول بعمر سنتين. من إنتاج الولايات المتحدة.', 'الشوط الأول، سباق للخيول المبتدئة بعمر سنتين. من إنتاج الولايات المتحدة.')
) AS m("slug", "old_text", "new_text")
WHERE t."slug" = m."slug" AND t."report_ar" = m."old_text";--> statement-breakpoint

UPDATE "content"."wins" AS t SET "photo_alt_ar" = m."new_text"
FROM (VALUES
  ('miss-yechance-ebf-restricted-novice-stakes-2025', 'حصان كستنائي بوجه أبيض وفارسه بزيّ كحلي وخوذة حمراء يتسابقان في المقدمة على العشب', 'حصان كستنائي بغرّة بيضاء وفارسه بزيّ كحلي وخوذة حمراء يتسابقان في المقدمة على العشب'),
  ('antrim-all-weather-handicap-2025', 'حصان كستنائي وفارسه بالزيّ الأزرق وخوذة زرقاء يتسابقان على الحلبة الرملية ليلًا، وخلفهما سياج نادي دبي للسباقات', 'حصان كستنائي وفارسه بزيّ أزرق وخوذة زرقاء يتسابقان على المضمار الرملي ليلًا، وخلفهما سياج نادي دبي لسباق الخيل'),
  ('miss-yechance-dp-world-express-handicap-2026', 'حصان كستنائي بوجه أبيض وفارسه بزيّ أزرق وخوذة وردية يرفع إبهامه في حلبة الفائزين ليلًا وسط مجموعة من الأشخاص المبتسمين، وبجانبه صدرية DP World رقم 15', 'حصان كستنائي بغرّة بيضاء وفارسه بزيّ أزرق وخوذة وردية يرفع إبهامه في دائرة الفائزين ليلًا وسط مجموعة من الأشخاص المبتسمين، وبجانبه صدرية DP World رقم 15'),
  ('antrim-azizi-milan-handicap-2026', 'حصان كستنائي وفارسه بالزيّ الأزرق وخوذة زرقاء يتسابقان على الحلبة الرملية ليلًا، وخلفهما سياج نادي دبي للسباقات', 'حصان كستنائي وفارسه بزيّ أزرق وخوذة زرقاء يتسابقان على المضمار الرملي ليلًا، وخلفهما سياج نادي دبي لسباق الخيل'),
  ('vercors-emaar-velocity-handicap-2026', 'Vercors والفارس سيلفستري دي سوزا بالأزرق يتسابقان على العشب في ميدان تحت الأضواء', 'Vercors والفارس سلفيستر دي سوزا بالأزرق يتسابقان على العشب في ميدان تحت الأضواء'),
  ('miss-yechance-irish-thoroughbred-marketing-handicap-2026', 'Miss Yechance والفارس جاك نيكولز ورجلان في حلبة الفائزين في يورك', 'Miss Yechance والفارس جاك نيكولز ورجلان في دائرة الفائزين في يورك'),
  ('buraak-uae-president-cup-2026', 'Buraak والفارس محسن لافرم بالأزرق يفوزان على الرمل في الدار البيضاء - أنفا أمام لوحة المهرجان المغربي الإماراتي', 'Buraak والفارس محسن لفرم بالأزرق يفوزان على الرمل في الدار البيضاء - أنفا أمام لوحة المهرجان المغربي الإماراتي'),
  ('miss-yechance-dubai-international-airport-world-trophy-2026', 'Miss Yechance والفارس جاك نيكولز يعودان إلى حلبة الفائزين بينما يحتفل الفريق', 'Miss Yechance والفارس جاك نيكولز يعودان إلى دائرة الفائزين بينما يحتفل الفريق'),
  ('miss-yechance-prix-de-l-abbaye-de-longchamp-2026', 'فريق Miss Yechance والفارس جاك نيكولز يحتفلون في حلبة الفائزين مع لافتة سباق Prix de l''Abbaye de Longchamp لعام 2026', 'فريق Miss Yechance والفارس جاك نيكولز يحتفلون في دائرة الفائزين مع لافتة سباق Prix de l''Abbaye de Longchamp لعام 2026'),
  ('majd-al-leith-azizi-riviera-2026', 'Majd Al Leith رقم 10 والفارس دانيال تدهوب بالزيّ الأزرق والخوذة الخضراء يعدوان على المضمار الرملي في ميدان تحت الأضواء', 'Majd Al Leith رقم 10 والفارس دانيال تودهوب بالزيّ الأزرق والخوذة الخضراء يعدوان على المضمار الرملي في ميدان تحت الأضواء'),
  ('mossoul-al-asayl-maiden-2026', 'Mossoul رقم 4 والفارس دانيال تدهوب بالزيّ الأزرق والأبيض يعدوان على العشب أمام لوحة مضمار أبوظبي للسباق', 'Mossoul رقم 4 والفارس دانيال تودهوب بالزيّ الأزرق والأبيض يعدوان على العشب أمام لوحة مضمار أبوظبي للسباق'),
  ('al-leith-warrior-the-ghaf-tree-stakes-2026', 'Al Leith Warrior رقم 1 والفارس دانيال تدهوب بالزيّ الأزرق والأبيض يعدوان على المضمار الرملي في جبل علي متقدّمين على منافس', 'Al Leith Warrior رقم 1 والفارس دانيال تودهوب بالزيّ الأزرق والأبيض يعدوان على المضمار الرملي في جبل علي متقدّمين على منافس'),
  ('al-leith-shadow-arn-2026', 'Al Leith Shadow رقم 1 والفارس دانيال تدهوب بالزيّ الأزرق والرمادي يعدوان على المضمار الرملي في ميدان أمام ساعة لونجين ولوحة التوقيت الزرقاء الكبيرة', 'Al Leith Shadow رقم 1 والفارس دانيال تودهوب بالزيّ الأزرق والرمادي يعدوان على المضمار الرملي في ميدان أمام ساعة لونجين ولوحة التوقيت الزرقاء الكبيرة'),
  ('al-laith-uae-breeders-cup-for-arabian-purebreds-2026', 'Al Laith، الحصان الرمادي بغطاء رأس أحمر، والفارس كونور بيزلي بالزيّ الأزرق، عائدان بعد السباق مع سائس يرتدي صدرية مضمار أبوظبي للسباق رقم 4', 'Al Laith، الحصان الرمادي بغطاء رأس أحمر، والفارس كونور بيسلي بالزيّ الأزرق، عائدان بعد السباق مع سائس يرتدي صدرية مضمار أبوظبي للسباق رقم 4')
) AS m("slug", "old_text", "new_text")
WHERE t."slug" = m."slug" AND t."photo_alt_ar" = m."old_text";--> statement-breakpoint

UPDATE "content"."wins" AS t SET "jockey_ar" = m."new_text"
FROM (VALUES
  ('rakaan-2yo-maiden-stakes-daaeem-incentive-race-2025', 'دانيال تدهوب', 'دانيال تودهوب'),
  ('vercors-emaar-velocity-handicap-2026', 'سيلفستري دي سوزا', 'سلفيستر دي سوزا'),
  ('buraak-uae-president-cup-2026', 'محسن لافرم', 'محسن لفرم'),
  ('majd-al-leith-azizi-riviera-2026', 'دانيال تدهوب', 'دانيال تودهوب'),
  ('mossoul-al-asayl-maiden-2026', 'دانيال تدهوب', 'دانيال تودهوب'),
  ('al-leith-warrior-the-ghaf-tree-stakes-2026', 'دانيال تدهوب', 'دانيال تودهوب'),
  ('al-leith-shadow-arn-2026', 'دانيال تدهوب', 'دانيال تودهوب'),
  ('al-laith-uae-breeders-cup-for-arabian-purebreds-2026', 'كونور بيزلي', 'كونور بيسلي')
) AS m("slug", "old_text", "new_text")
WHERE t."slug" = m."slug" AND t."jockey_ar" = m."old_text";--> statement-breakpoint

UPDATE "content"."wins" AS t SET "race_name_ar" = m."new_text"
FROM (VALUES
  ('antrim-all-weather-handicap-2025', 'هاندكاب على المضمار الصناعي', 'سباق تكافؤ على المضمار الصناعي')
) AS m("slug", "old_text", "new_text")
WHERE t."slug" = m."slug" AND t."race_name_ar" = m."old_text";--> statement-breakpoint

UPDATE "content"."wins" AS t SET "going_ar" = m."new_text"
FROM (VALUES
  ('laith-prix-alsace-lait-prix-du-rhin-2026', 'أرض جيدة لينة', 'جيدة إلى لينة'),
  ('spareo-prix-mushrae-2026', 'جيد لين', 'جيدة إلى لينة'),
  ('karama-al-leith-prix-du-clos-guiot-2026', 'عادي', 'عادية'),
  ('ezz-al-leith-ebf-novice-stakes-2026', 'عادي', 'عادية')
) AS m("slug", "old_text", "new_text")
WHERE t."slug" = m."slug" AND t."going_ar" = m."old_text";--> statement-breakpoint

UPDATE "content"."wins" AS t SET "news_photo_alt_ar" = m."new_text"
FROM (VALUES
  ('majd-al-leith-azizi-riviera-2026', 'Majd Al Leith رقم 10 والفارس دانيال تدهوب يعدوان على المضمار الرملي في ميدان أمام لوحة التوقيت الزرقاء الكبيرة', 'Majd Al Leith رقم 10 والفارس دانيال تودهوب يعدوان على المضمار الرملي في ميدان أمام لوحة التوقيت الزرقاء الكبيرة')
) AS m("slug", "old_text", "new_text")
WHERE t."slug" = m."slug" AND t."news_photo_alt_ar" = m."old_text";
