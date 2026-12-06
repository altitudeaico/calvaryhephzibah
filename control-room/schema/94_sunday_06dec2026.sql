-- ============================================================
-- 94_sunday_06dec2026.sql
-- Sunday 6 December 2026 · Unchanging Faithfulness · Bishop Bayo Yusuf
-- Idempotent when run in the SQL editor: deletes anything for 2026-12-06 first, then re-inserts.
--
-- SONGS: same set as 29 Nov (as finally published: Take All the Praise as the offering song). Lyrics resolve
--   from the 29 Nov plan. Keys TBC.
-- SCRIPTURE: Sister Petty: Hebrews 13:1-9 (position 100). ESV was requested; the Control Room library has
--   no ESV, so KJV is loaded.
-- THUMBNAIL: ChatGPT final (v=2).
-- ============================================================

-- clear any previous seed for this date
delete from control_room_plan_items    where plan_id in (select id from control_room_plans where service_date = '2026-12-06');
delete from control_room_plan_speakers where plan_id in (select id from control_room_plans where service_date = '2026-12-06');
delete from control_room_plans         where service_date = '2026-12-06';
delete from control_room_images        where category = 'sermon' and data_url like 'https://calvaryhephzibah.co.uk/sermon-thumbnail-06-dec-2026.jpg%';
delete from cos_services               where service_date = '2026-12-06';

-- plan
insert into control_room_plans (service_date, notes) values ('2026-12-06',
 'Unchanging Faithfulness (Bishop Bayo Yusuf). Same set as 29 Nov: praise While I''m Waiting, See a Victory; worship Be Lifted Medley (three parts); offering Take All the Praise; keys TBC. Reading by Sister Petty: Hebrews 13:1-9, ESV requested, KJV on screen (ESV not in the library).');

-- songs (lyrics resolve from the 29 Nov plan / library)
with p as (select id from control_room_plans where service_date = '2026-12-06'),
s(pos, title, section) as (values
  (1,'While I''m Waiting','praise'),
  (2,'See a Victory','praise'),
  (3,'Be Lifted Medley 1 · Be Lifted / All Glorious God','worship'),
  (4,'Be Lifted Medley 2 · Ancient of Days / Reign Reign','worship'),
  (5,'Be Lifted Medley 3 · Every Knee Will Bow / Hallelujah','worship'),
  (6,'Take All the Praise','offering'))
insert into control_room_plan_items (plan_id, position, kind, title, slides, section)
select p.id, s.pos, 'song', s.title,
       coalesce(
         (select i2.slides from control_room_plan_items i2
            join control_room_plans p2 on p2.id = i2.plan_id
           where lower(i2.title) = lower(s.title) and i2.kind = 'song'
             and p2.service_date < '2026-12-06'
             and i2.slides::text not like '%to be added%'
           order by p2.service_date desc limit 1),
         (select cs.slides from control_room_songs cs where lower(cs.title) = lower(s.title)
             and cs.slides::text not like '%to be added%' limit 1),
         jsonb_build_array(jsonb_build_object('line1','[lyrics to be added]','line2', s.title))),
       s.section
from p, s;

-- sermon image (ChatGPT final, v=2)
insert into control_room_images (name, category, data_url, width, height, media_type)
values ('Sermon · 6 Dec 2026 · Unchanging Faithfulness (Bishop Bayo Yusuf)', 'sermon',
        'https://calvaryhephzibah.co.uk/sermon-thumbnail-06-dec-2026.jpg?v=2', 1280, 720, 'image');

-- speakers
with p as (select id from control_room_plans where service_date = '2026-12-06'),
img as (select id from control_room_images where data_url like 'https://calvaryhephzibah.co.uk/sermon-thumbnail-06-dec-2026.jpg%' limit 1),
sp(pos, role, name, notes) as (values
  (1,'Welcome & Bible Reading','Pastor Gbenga Adebanjo',null),
  (2,'Opening Prayer','Sister Folake or Pastor Funke Adebanjo',null),
  (3,'Worship',null,'Worship Team · same set as 29 Nov · keys TBC'),
  (4,'Communion','Pastor Shade Olatoye',null),
  (5,'Media Awareness','Pastor Gbenga Adebanjo',null),
  (6,'Announcements','Pastor Kayode Ogungbenro',null),
  (7,'Bible Reading','Sister Petty','Hebrews 13:1-9 · ESV requested, KJV on screen'),
  (8,'Sermon','Bishop Bayo Yusuf','Unchanging Faithfulness · Guest Minister'),
  (9,'Closing Prayer','Mummy Akintunde',null),
  (10,'Benediction','Pastor Funke Adebanjo or Sister Folake',null))
insert into control_room_plan_speakers (plan_id, position, role, name, notes, image_id)
select p.id, sp.pos, sp.role, sp.name, sp.notes, case when sp.role = 'Sermon' then (select id from img) end
from p, sp;

-- Bible reading (KJV; ESV not in control_room_bible)
select cr_add_scripture_to_plan(p_service_date => '2026-12-06'::date, p_position => 100,
  p_book => 'Hebrews', p_chapter => 13, p_verse_start => 1, p_verse_end => 9, p_section => 'reading', p_version => 'KJV');

-- Calvary OS service record
insert into cos_services (service_date, badge, preacher, sermon_title, sermon_subtitle, scripture, worship_leader,
                          order_of_service, songs, band, notes, thumbnail_url)
values ('2026-12-06', null, 'Bishop Bayo Yusuf', 'Unchanging Faithfulness', null,
 'Hebrews 13:1-9', null,
 '[{"n": 1, "item": "Welcome & Bible Reading", "type": "normal", "assigned": "Pastor Gbenga Adebanjo"}, {"n": 2, "item": "Opening Prayer", "type": "normal", "assigned": "Sister Folake or Pastor Funke Adebanjo"}, {"n": 3, "item": "Worship", "type": "normal", "assigned": "Worship Team"}, {"n": 4, "item": "Communion", "type": "normal", "assigned": "Pastor Shade Olatoye"}, {"n": 5, "item": "Media Awareness", "type": "normal", "assigned": "Pastor Gbenga Adebanjo"}, {"n": 6, "item": "Announcements", "type": "normal", "assigned": "Pastor Kayode Ogungbenro"}, {"n": 7, "item": "Bible Reading", "type": "highlight", "assigned": "Sister Petty", "notes": "Hebrews 13:1-9 (ESV)"}, {"n": 8, "item": "Sermon · Unchanging Faithfulness", "type": "sermon", "assigned": "Bishop Bayo Yusuf"}, {"n": 9, "item": "Closing Prayer", "type": "normal", "assigned": "Mummy Akintunde"}, {"n": 10, "item": "Benediction", "type": "normal", "assigned": "Pastor Funke Adebanjo or Sister Folake"}]'::jsonb,
 '[{"title": "While I''m Waiting (Travis Greene)", "lyrics": null, "section": "Praise"}, {"title": "See a Victory (Elevation Worship)", "lyrics": null, "section": "Praise"}, {"title": "Be Lifted Medley (MOG Music): Oh Be Lifted / Elohim / Hallelujah", "lyrics": null, "section": "Worship"}, {"title": "Take All the Praise (Eben)", "lyrics": null, "section": "Offering"}]'::jsonb, '[]'::jsonb,
 'Same set as 29 Nov; keys TBC. Reading requested in ESV; KJV shown on screen. Thumbnail is the ChatGPT final (v=2).',
 'https://calvaryhephzibah.co.uk/sermon-thumbnail-06-dec-2026.jpg?v=2');

notify pgrst, 'reload schema';

-- VERIFY
select (select count(*) from control_room_plan_items i join control_room_plans p on p.id=i.plan_id where p.service_date='2026-12-06' and kind='song') songs,
       (select count(*) from control_room_plan_items i join control_room_plans p on p.id=i.plan_id where p.service_date='2026-12-06' and kind<>'song') scripture,
       (select count(*) from control_room_plan_speakers s join control_room_plans p on p.id=s.plan_id where p.service_date='2026-12-06') speakers;
select i.title from control_room_plan_items i join control_room_plans p on p.id=i.plan_id
 where p.service_date='2026-12-06' and i.slides::text like '%to be added%';
