-- ============================================================
-- 96_carol_service_13dec2026.sql
-- Christmas Carol Service · Sunday 13 December 2026. Applied 12 Dec 2026 via the Supabase connector (insert-only).
-- Kept here as the record; re-running would duplicate rows unless the 2026-12-13 plan is removed first.
--
-- Commandant: Ps Kayode Ogungbenro. Sermon: CHRISTMAS: Also A Story of Hope and Devotion, Rev Dr. Shade Olatoye (see end).
-- Reserve readers: Sis Bukky, Sis Tinu, Sis Folake Shokoya, Sis Pauline (in plan notes only).
-- Readings KJV, references as sent. To confirm: 4th Lesson Luke 2:18-26 and 5th Lesson Luke 2:17-20 overlap;
--   the order of service header said 2025.
-- Songs: Away in a Manger and Joy to the World loaded with the traditional public-domain verses (repeats collapsed,
--   divine names in caps); Receive My Worship and All of My Worship are placeholders (not in the library).
-- The Broadcast Graphics production for this date (Christmas at Calvary 2026) was created by 95_broadcast_graphics.sql.
-- ============================================================

insert into control_room_plans (service_date, notes) values ('2026-12-13',
 'Christmas Carol Service. Commandant: Ps Kayode Ogungbenro. Sermon: CHRISTMAS: Also A Story of Hope and Devotion (preacher not named in the order of service). Reserve readers: Sis Bukky, Sis Tinu, Sis Folake Shokoya, Sis Pauline. Readings KJV, references as sent (4th Lesson Luke 2:18-26 and 5th Lesson Luke 2:17-20 overlap; to confirm).');

with p as (select id from control_room_plans where service_date = '2026-12-13'),
sp(pos, role, name, notes) as (values
  (0,'Commandant','Ps Kayode Ogungbenro',null),
  (1,'Welcome','Rev Shade Olatoye',null),
  (2,'Opening Prayer','Mummy Dorcas Akintunde',null),
  (3,'1st Lesson','Bro Ernest Omoriege','Genesis 3:8-15'),
  (4,'Sunday School',null,null),
  (5,'Worship',null,'Receive My Worship · All of My Worship'),
  (6,'Worship',null,'Away in a Manger'),
  (7,'2nd Lesson','Sis Esther Martins','Isaiah 9:2, 6-7'),
  (8,'3rd Lesson','Sis Kemi Awolesi','Matthew 1:18-23'),
  (9,'4th Lesson','Deacon Femi Osipitan','Luke 2:18-26'),
  (10,'Worship',null,'Joy to the World'),
  (11,'5th Lesson','Sis. Morayo','Luke 2:17-20'),
  (12,'6th Lesson','Sis Vanny Otobrise','Matthew 2:1-2'),
  (13,'Presentations',null,null),
  (14,'Communion',null,null),
  (15,'Announcements & Gifts','Sis Kemi Ogungbenro',null),
  (16,'7th Lesson','Sis. Margaret','John 1:1'),
  (17,'8th Lesson','Deaconess Janet','John 1:10-14'),
  (18,'Presentations',null,null),
  (19,'Sermon',null,'CHRISTMAS: Also A Story of Hope and Devotion'),
  (20,'Closing Prayer','Mummy Osho',null),
  (21,'Closing Song',null,'Worship Team'),
  (22,'Benediction','Deacon Labi Shokoya',null))
insert into control_room_plan_speakers (plan_id, position, role, name, notes, image_id)
select p.id, sp.pos, sp.role, sp.name, sp.notes, null from p, sp;

with p as (select id from control_room_plans where service_date = '2026-12-13')
insert into control_room_plan_items (plan_id, position, kind, title, slides, section)
select p.id, s.pos, 'song', s.title, s.slides::jsonb, s.section from p, (values
 (1,'Receive My Worship','[{"line1":"[lyrics to be added]","line2":"Receive My Worship"}]','worship'),
 (2,'All of My Worship','[{"line1":"[lyrics to be added]","line2":"All of My Worship"}]','worship'),
 (3,'Away in a Manger','[
   {"line1":"Away in a manger, no crib for a bed,","line2":"The little LORD JESUS laid down HIS sweet head."},
   {"line1":"The stars in the sky looked down where HE lay,","line2":"The little LORD JESUS asleep on the hay."},
   {"line1":"The cattle are lowing, the Baby awakes,","line2":"But little LORD JESUS, no crying HE makes;"},
   {"line1":"I love Thee, LORD JESUS, look down from the sky,","line2":"And stay by my cradle till morning is nigh."},
   {"line1":"Be near me, LORD JESUS, I ask Thee to stay","line2":"Close by me forever, and love me, I pray;"},
   {"line1":"Bless all the dear children in Thy tender care,","line2":"And fit us for heaven to live with Thee there."}]','carol'),
 (4,'Joy to the World','[
   {"line1":"Joy to the world! The LORD is come;","line2":"Let earth receive her King;"},
   {"line1":"Let every heart prepare HIM room,","line2":"And heaven and nature sing,"},
   {"line1":"And heaven, and heaven,","line2":"and nature sing."},
   {"line1":"Joy to the earth! The Saviour reigns;","line2":"Let men their songs employ;"},
   {"line1":"While fields and floods, rocks, hills and plains","line2":"Repeat the sounding joy,"},
   {"line1":"Repeat, repeat,","line2":"the sounding joy."},
   {"line1":"No more let sins and sorrows grow,","line2":"Nor thorns infest the ground;"},
   {"line1":"HE comes to make HIS blessings flow","line2":"Far as the curse is found,"},
   {"line1":"Far as, far as,","line2":"the curse is found."},
   {"line1":"HE rules the world with truth and grace,","line2":"And makes the nations prove"},
   {"line1":"The glories of HIS righteousness,","line2":"And wonders of HIS love,"},
   {"line1":"And wonders, wonders,","line2":"of HIS love."}]','carol')
) as s(pos, title, slides, section);

select cr_add_scripture_to_plan(p_service_date => '2026-12-13'::date, p_position => 100, p_book => 'Genesis', p_chapter => 3, p_verse_start => 8, p_verse_end => 15, p_section => 'reading', p_version => 'KJV');
select cr_add_scripture_to_plan(p_service_date => '2026-12-13'::date, p_position => 101, p_book => 'Isaiah', p_chapter => 9, p_verse_start => 2, p_verse_end => 2, p_section => 'reading', p_version => 'KJV');
select cr_add_scripture_to_plan(p_service_date => '2026-12-13'::date, p_position => 102, p_book => 'Isaiah', p_chapter => 9, p_verse_start => 6, p_verse_end => 7, p_section => 'reading', p_version => 'KJV');
select cr_add_scripture_to_plan(p_service_date => '2026-12-13'::date, p_position => 103, p_book => 'Matthew', p_chapter => 1, p_verse_start => 18, p_verse_end => 23, p_section => 'reading', p_version => 'KJV');
select cr_add_scripture_to_plan(p_service_date => '2026-12-13'::date, p_position => 104, p_book => 'Luke', p_chapter => 2, p_verse_start => 18, p_verse_end => 26, p_section => 'reading', p_version => 'KJV');
select cr_add_scripture_to_plan(p_service_date => '2026-12-13'::date, p_position => 105, p_book => 'Luke', p_chapter => 2, p_verse_start => 17, p_verse_end => 20, p_section => 'reading', p_version => 'KJV');
select cr_add_scripture_to_plan(p_service_date => '2026-12-13'::date, p_position => 106, p_book => 'Matthew', p_chapter => 2, p_verse_start => 1, p_verse_end => 2, p_section => 'reading', p_version => 'KJV');
select cr_add_scripture_to_plan(p_service_date => '2026-12-13'::date, p_position => 107, p_book => 'John', p_chapter => 1, p_verse_start => 1, p_verse_end => 1, p_section => 'reading', p_version => 'KJV');
select cr_add_scripture_to_plan(p_service_date => '2026-12-13'::date, p_position => 108, p_book => 'John', p_chapter => 1, p_verse_start => 10, p_verse_end => 14, p_section => 'reading', p_version => 'KJV');

notify pgrst, 'reload schema';

-- Applied afterwards (12 Dec 2026, migrations 97 and 98): Welcome and Sermon both by Rev Dr. Shade Olatoye.
update control_room_plan_speakers s set name = 'Rev Dr. Shade Olatoye'
from control_room_plans p
where p.id = s.plan_id and p.service_date = '2026-12-13' and (s.role = 'Sermon' or s.name = 'Rev Shade Olatoye');
update control_room_plans set notes = replace(notes, '(preacher not named in the order of service)', '(preacher: Rev Dr. Shade Olatoye)')
where service_date = '2026-12-13';

-- Also applied 12 Dec 2026 (migrations 99-101): plan notes marked "references as written (confirmed 12 Dec)";
-- sermon thumbnail added to control_room_images and linked to the Sermon item; cos_services row for 2026-12-13
-- (badge Christmas Carol Service, 22-item order, 4 songs, thumbnail v=2).

-- Applied 12 Dec 2026 (migration 102): "Receive My Worship" and "All of My Worship" are one song, My Worship
-- (Phil Thompson; lyrics supplied by Bolaji, repeats collapsed, 7 slides). Plan item 1 renamed and filled,
-- item 2 removed, song added to control_room_songs, OoS row 5 and cos_services updated to match.

-- Applied 12 Dec 2026 (migrations 103-104): at her request, displayed as "Pastor Shade Olatoye" (Welcome, Sermon,
-- plan notes, image name, cos_services). Thumbnail name line replaced; image URLs bumped to ?v=3.
