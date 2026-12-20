-- ============================================================
-- 97_sunday_20dec2026.sql
-- Sunday 20 December 2026 · Reflecting on The Year of Higher Service · Pastor Kayode Ogungbenro
-- Idempotent when run in the SQL editor: deletes anything for 2026-12-20 first, then re-inserts.
--
-- SONGS: confirmed by Bolaji Adebanjo on 20 Dec: praise Give Thanks to the Lord, Thank You Lord (Don Moen),
--   Beautiful One; worship MOG medley (Be Lifted Medley, three parts); offering Every Praise; end Thank You Lord. Keys TBC.
-- SCRIPTURE: Brother Chinedu Paul: Matthew 25:14-16 (position 100); Brother Emmanuel Ariyibi: Matthew 25:17-30
--   (position 101). KJV.
-- THUMBNAIL: ChatGPT final (v=2).
-- ============================================================

-- clear any previous seed for this date
delete from control_room_plan_items    where plan_id in (select id from control_room_plans where service_date = '2026-12-20');
delete from control_room_plan_speakers where plan_id in (select id from control_room_plans where service_date = '2026-12-20');
delete from control_room_plans         where service_date = '2026-12-20';
delete from control_room_images        where category = 'sermon' and data_url like 'https://calvaryhephzibah.co.uk/sermon-thumbnail-20-dec-2026.jpg%';
delete from cos_services               where service_date = '2026-12-20';

-- plan
insert into control_room_plans (service_date, notes) values ('2026-12-20',
 'Reflecting on The Year of Higher Service (Pastor Kayode Ogungbenro). Confirmed set (Bolaji Adebanjo): praise Give Thanks to the Lord, Thank You Lord (Don Moen), Beautiful One; worship MOG medley (Oh Be Lifted, Elohim, Every Knee Will Bow); offering Every Praise; end of service Thank You Lord; keys TBC. Readings: Brother Chinedu Paul Matthew 25:14-16, Brother Emmanuel Ariyibi Matthew 25:17-30 (KJV). To confirm: benediction, offering slot.');

-- songs (lyrics resolve from earlier plans / library)
with p as (select id from control_room_plans where service_date = '2026-12-20'),
s(pos, title, section) as (values
  (1,'Give Thanks to the Lord','praise'),
  (2,'Thank You Lord (Don Moen)','praise'),
  (3,'Beautiful One','praise'),
  (4,'Be Lifted Medley 1 · Be Lifted / All Glorious God','worship'),
  (5,'Be Lifted Medley 2 · Ancient of Days / Reign Reign','worship'),
  (6,'Be Lifted Medley 3 · Every Knee Will Bow / Hallelujah','worship'),
  (7,'Every Praise','offering'),
  (8,'Thank You Lord (Don Moen)','end'))
insert into control_room_plan_items (plan_id, position, kind, title, slides, section)
select p.id, s.pos, 'song', s.title,
       coalesce(
         (select i2.slides from control_room_plan_items i2
            join control_room_plans p2 on p2.id = i2.plan_id
           where lower(i2.title) = lower(s.title) and i2.kind = 'song'
             and p2.service_date < '2026-12-20'
             and i2.slides::text not like '%to be added%'
           order by p2.service_date desc limit 1),
         (select cs.slides from control_room_songs cs where lower(cs.title) = lower(s.title)
             and cs.slides::text not like '%to be added%' limit 1),
         jsonb_build_array(jsonb_build_object('line1','[lyrics to be added]','line2', s.title))),
       s.section
from p, s;

-- sermon image (ChatGPT final, v=2)
insert into control_room_images (name, category, data_url, width, height, media_type)
values ('Sermon · 20 Dec 2026 · Reflecting on The Year of Higher Service (Pastor Kayode Ogungbenro)', 'sermon',
        'https://calvaryhephzibah.co.uk/sermon-thumbnail-20-dec-2026.jpg?v=2', 1280, 720, 'image');

-- speakers
with p as (select id from control_room_plans where service_date = '2026-12-20'),
img as (select id from control_room_images where data_url like 'https://calvaryhephzibah.co.uk/sermon-thumbnail-20-dec-2026.jpg%' limit 1),
sp(pos, role, name, notes) as (values
  (1,'Welcome & Bible Reading','Pastor Shade Olatoye',null),
  (2,'Opening Prayer','Pastor Kemi Ogungbenro',null),
  (3,'Worship',null,'Worship Team · praise Give Thanks to the Lord, Thank You Lord, Beautiful One; MOG medley; offering Every Praise; end Thank You Lord · keys TBC'),
  (4,'Communion','Pastor Shade Olatoye',null),
  (5,'Media Awareness','Pastor Kemi Ogungbenro',null),
  (6,'Announcements','Pastor Kayode Ogungbenro',null),
  (7,'Bible Reading','Brother Chinedu Paul','Matthew 25:14-16'),
  (8,'Bible Reading','Brother Emmanuel Ariyibi','Matthew 25:17-30'),
  (9,'Sermon','Pastor Kayode Ogungbenro','Reflecting on The Year of Higher Service'),
  (10,'Closing Prayer','Sister Petty',null),
  (11,'Benediction',null,'TBC'))
insert into control_room_plan_speakers (plan_id, position, role, name, notes, image_id)
select p.id, sp.pos, sp.role, sp.name, sp.notes, case when sp.role = 'Sermon' then (select id from img) end
from p, sp;

-- Bible readings (KJV)
select cr_add_scripture_to_plan(p_service_date => '2026-12-20'::date, p_position => 100,
  p_book => 'Matthew', p_chapter => 25, p_verse_start => 14, p_verse_end => 16, p_section => 'reading', p_version => 'KJV');
select cr_add_scripture_to_plan(p_service_date => '2026-12-20'::date, p_position => 101,
  p_book => 'Matthew', p_chapter => 25, p_verse_start => 17, p_verse_end => 30, p_section => 'reading', p_version => 'KJV');

-- Calvary OS service record
insert into cos_services (service_date, badge, preacher, sermon_title, sermon_subtitle, scripture, worship_leader,
                          order_of_service, songs, band, notes, thumbnail_url)
values ('2026-12-20', null, 'Pastor Kayode Ogungbenro', 'Reflecting on The Year of Higher Service', null,
 'Matthew 25:14-30', null,
 '[{"n": 1, "item": "Welcome & Bible Reading", "type": "normal", "assigned": "Pastor Shade Olatoye"}, {"n": 2, "item": "Opening Prayer", "type": "normal", "assigned": "Pastor Kemi Ogungbenro"}, {"n": 3, "item": "Worship", "type": "normal", "assigned": "Worship Team"}, {"n": 4, "item": "Communion", "type": "normal", "assigned": "Pastor Shade Olatoye"}, {"n": 5, "item": "Media Awareness", "type": "normal", "assigned": "Pastor Kemi Ogungbenro"}, {"n": 6, "item": "Announcements", "type": "normal", "assigned": "Pastor Kayode Ogungbenro"}, {"n": 7, "item": "Bible Reading", "type": "highlight", "assigned": "Brother Chinedu Paul; Brother Emmanuel Ariyibi", "notes": "Matthew 25:14-16; Matthew 25:17-30 (KJV)"}, {"n": 8, "item": "Sermon \u00b7 Reflecting on The Year of Higher Service", "type": "sermon", "assigned": "Pastor Kayode Ogungbenro"}, {"n": 9, "item": "Closing Prayer", "type": "normal", "assigned": "Sister Petty"}, {"n": 10, "item": "Benediction", "type": "normal", "assigned": "TBC"}]'::jsonb,
 '[{"title": "Give Thanks to the Lord", "lyrics": null, "section": "Praise"}, {"title": "Thank You Lord (Don Moen)", "lyrics": null, "section": "Praise"}, {"title": "Beautiful One", "lyrics": null, "section": "Praise"}, {"title": "Be Lifted Medley (MOG Music): Oh Be Lifted / Elohim / Every Knee Will Bow", "lyrics": null, "section": "Worship"}, {"title": "Every Praise (Hezekiah Walker)", "lyrics": null, "section": "Offering"}, {"title": "Thank You Lord (Don Moen)", "lyrics": null, "section": "End of Service"}]'::jsonb, '[]'::jsonb,
 'Confirmed set from Bolaji Adebanjo on the morning; offering Every Praise; end of service Thank You Lord; keys TBC. Two readings, KJV. Benediction TBC; offering not itemised. Thumbnail is the ChatGPT final (v=2).',
 'https://calvaryhephzibah.co.uk/sermon-thumbnail-20-dec-2026.jpg?v=2');

notify pgrst, 'reload schema';

-- VERIFY
select (select count(*) from control_room_plan_items i join control_room_plans p on p.id=i.plan_id where p.service_date='2026-12-20' and kind='song') songs,
       (select count(*) from control_room_plan_items i join control_room_plans p on p.id=i.plan_id where p.service_date='2026-12-20' and kind<>'song') scripture,
       (select count(*) from control_room_plan_speakers s join control_room_plans p on p.id=s.plan_id where p.service_date='2026-12-20') speakers;
select i.title from control_room_plan_items i join control_room_plans p on p.id=i.plan_id
 where p.service_date='2026-12-20' and i.slides::text like '%to be added%';
