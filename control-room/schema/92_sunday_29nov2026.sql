-- ============================================================
-- 92_sunday_29nov2026.sql
-- Sunday 29 November 2026 · Go Ye Therefore (with the Full Gospel) · Dr Robert Johnson
-- Idempotent when run in the SQL editor: deletes anything for 2026-11-29 first, then re-inserts.
--
-- SONGS: new set. Praise: Take All the Praise (Eben), While I'm Waiting (Travis Greene), See a Victory
--   (Elevation Worship): not in the library, placeholder slides. Worship: Be Lifted Medley (MOG Music) as three
--   items using the 1 Nov canonical titles; parts 1 and 3 carry the refrains from the 1 Nov stage page
--   because the library copies of those parts hold placeholder slides. Part 2 ("Elohim") resolves from prior plans.
--   No offering or end-of-service song given. Keys TBC.
-- SCRIPTURE: Sister Kemi Ajayi: Mark 16:15-18 (position 100), KJV.
-- FLAGS: offering not in the order of service; Welcome Bible reading has no passage; "Dr Robert Johnson" read as
--   last week's Dr Robert Abdullahi Johnson; "Pastor Gbenga" read as Pastor Gbenga Adebanjo;
--   thumbnail is a text-only placeholder (v=1) until the ChatGPT final.
-- ============================================================

-- clear any previous seed for this date
delete from control_room_plan_items    where plan_id in (select id from control_room_plans where service_date = '2026-11-29');
delete from control_room_plan_speakers where plan_id in (select id from control_room_plans where service_date = '2026-11-29');
delete from control_room_plans         where service_date = '2026-11-29';
delete from control_room_images        where category = 'sermon' and data_url like 'https://calvaryhephzibah.co.uk/sermon-thumbnail-29-nov-2026.jpg%';
delete from cos_services               where service_date = '2026-11-29';

-- plan
insert into control_room_plans (service_date, notes) values ('2026-11-29',
 'Go Ye Therefore (with the Full Gospel) (Dr Robert Johnson). New set: three praise songs (lyrics to be added) and the Be Lifted Medley in three parts; keys TBC. Reading by Sister Kemi Ajayi: Mark 16:15-18 (KJV). No offering listed; no offering or closing song given.');

-- songs
with p as (select id from control_room_plans where service_date = '2026-11-29'),
s(pos, title, section, fixed) as (values
  (1,'Take All the Praise','praise',null::jsonb),
  (2,'While I''m Waiting','praise',null::jsonb),
  (3,'See a Victory','praise',null::jsonb),
  (4,'Be Lifted Medley 1 · Be Lifted / All Glorious God','worship',
     '[{"line1":"Oh, be lifted","line2":"Above all other gods"},{"line1":"We lay our crowns","line2":"And worship You"},{"line1":"All glorious God","line2":"We praise Your name"},{"line1":"We lay down our crowns, Lord","line2":"And worship You"}]'::jsonb),
  (5,'Be Lifted Medley 2 · Ancient of Days / Reign Reign','worship',null::jsonb),
  (6,'Be Lifted Medley 3 · Every Knee Will Bow / Hallelujah','worship',
     '[{"line1":"Every knee will bow down","line2":"Every tongue confess and say Hallelujah"},{"line1":"Every knee will bow down","line2":"Every tongue confess"},{"line1":"Hallelujah","line2":""}]'::jsonb))
insert into control_room_plan_items (plan_id, position, kind, title, slides, section)
select p.id, s.pos, 'song', s.title,
       coalesce(
         s.fixed,
         (select i2.slides from control_room_plan_items i2
            join control_room_plans p2 on p2.id = i2.plan_id
           where lower(i2.title) = lower(s.title) and i2.kind = 'song'
             and p2.service_date < '2026-11-29'
             and i2.slides::text not like '%to be added%'
           order by p2.service_date desc limit 1),
         (select cs.slides from control_room_songs cs where lower(cs.title) = lower(s.title)
             and cs.slides::text not like '%to be added%' limit 1),
         jsonb_build_array(jsonb_build_object('line1','[lyrics to be added]','line2', s.title))),
       s.section
from p, s;

-- sermon image (text-only placeholder, v=1)
insert into control_room_images (name, category, data_url, width, height, media_type)
values ('Sermon · 29 Nov 2026 · Go Ye Therefore (with the Full Gospel) (Dr Robert Johnson)', 'sermon',
        'https://calvaryhephzibah.co.uk/sermon-thumbnail-29-nov-2026.jpg?v=1', 1280, 720, 'image');

-- speakers
with p as (select id from control_room_plans where service_date = '2026-11-29'),
img as (select id from control_room_images where data_url like 'https://calvaryhephzibah.co.uk/sermon-thumbnail-29-nov-2026.jpg%' limit 1),
sp(pos, role, name, notes) as (values
  (1,'Welcome & Bible Reading','Pastor Kayode Ogungbenro','No passage given'),
  (2,'Opening Prayer','Deaconess Janet Oviri',null),
  (3,'Worship',null,'Worship Team · new set · praise lyrics pending · all keys TBC'),
  (4,'Communion','Pastor Shade Olatoye',null),
  (5,'Media Awareness','Pastor Gbenga Adebanjo','Sent as "Pastor Gbenga"'),
  (6,'Announcements','Pastor Kayode Ogungbenro',null),
  (7,'Bible Reading','Sister Kemi Ajayi','Mark 16:15-18 · KJV'),
  (8,'Sermon','Dr Robert Johnson','Go Ye Therefore (with the Full Gospel) · Guest Minister · sent as "Dr Robert Johnson"'),
  (9,'Closing Prayer','Deacon Labi Sokoya',null),
  (10,'Benediction','Pastor Funke Adebanjo',null))
insert into control_room_plan_speakers (plan_id, position, role, name, notes, image_id)
select p.id, sp.pos, sp.role, sp.name, sp.notes, case when sp.role = 'Sermon' then (select id from img) end
from p, sp;

-- Bible reading (KJV)
select cr_add_scripture_to_plan(p_service_date => '2026-11-29'::date, p_position => 100,
  p_book => 'Mark', p_chapter => 16, p_verse_start => 15, p_verse_end => 18, p_section => 'reading', p_version => 'KJV');

-- Calvary OS service record
insert into cos_services (service_date, badge, preacher, sermon_title, sermon_subtitle, scripture, worship_leader,
                          order_of_service, songs, band, notes, thumbnail_url)
values ('2026-11-29', null, 'Dr Robert Johnson', 'Go Ye Therefore', 'with the Full Gospel',
 'Mark 16:15-18', null,
 '[{"n": 1, "item": "Welcome & Bible Reading", "type": "normal", "assigned": "Pastor Kayode Ogungbenro"}, {"n": 2, "item": "Opening Prayer", "type": "normal", "assigned": "Deaconess Janet Oviri"}, {"n": 3, "item": "Worship", "type": "normal", "assigned": "Worship Team"}, {"n": 4, "item": "Communion", "type": "normal", "assigned": "Pastor Shade Olatoye"}, {"n": 5, "item": "Media Awareness", "type": "normal", "assigned": "Pastor Gbenga Adebanjo"}, {"n": 6, "item": "Announcements", "type": "normal", "assigned": "Pastor Kayode Ogungbenro"}, {"n": 7, "item": "Bible Reading", "type": "highlight", "assigned": "Sister Kemi Ajayi", "notes": "Mark 16:15-18"}, {"n": 8, "item": "Sermon · Go Ye Therefore (with the Full Gospel)", "type": "sermon", "assigned": "Dr Robert Johnson"}, {"n": 9, "item": "Closing Prayer", "type": "normal", "assigned": "Deacon Labi Sokoya"}, {"n": 10, "item": "Benediction", "type": "normal", "assigned": "Pastor Funke Adebanjo"}]'::jsonb,
 '[{"title": "Take All the Praise (Eben)", "lyrics": null, "section": "Praise"}, {"title": "While I''m Waiting (Travis Greene)", "lyrics": null, "section": "Praise"}, {"title": "See a Victory (Elevation Worship)", "lyrics": null, "section": "Praise"}, {"title": "Be Lifted Medley (MOG Music): Oh Be Lifted / Elohim / Hallelujah", "lyrics": null, "section": "Worship"}]'::jsonb, '[]'::jsonb,
 'New set; praise lyrics pending; keys TBC. No offering listed; no offering or closing song. Welcome Bible reading passage not given. Thumbnail is a text-only placeholder (v=1).',
 'https://calvaryhephzibah.co.uk/sermon-thumbnail-29-nov-2026.jpg?v=1');

notify pgrst, 'reload schema';

-- VERIFY
select (select count(*) from control_room_plan_items i join control_room_plans p on p.id=i.plan_id where p.service_date='2026-11-29' and kind='song') songs,
       (select count(*) from control_room_plan_items i join control_room_plans p on p.id=i.plan_id where p.service_date='2026-11-29' and kind<>'song') scripture,
       (select count(*) from control_room_plan_speakers s join control_room_plans p on p.id=s.plan_id where p.service_date='2026-11-29') speakers;
select i.title from control_room_plan_items i join control_room_plans p on p.id=i.plan_id
 where p.service_date='2026-11-29' and i.slides::text like '%to be added%';
