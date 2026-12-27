-- ============================================================
-- 98_sunday_27dec2026.sql
-- Sunday 27 December 2026 · A Message of Hope · Pastor Shade Olatoye
-- Idempotent when run in the SQL editor: deletes anything for 2026-12-27 first, then re-inserts.
-- ============================================================

-- clear any previous seed for this date
delete from control_room_plan_items    where plan_id in (select id from control_room_plans where service_date = '2026-12-27');
delete from control_room_plan_speakers where plan_id in (select id from control_room_plans where service_date = '2026-12-27');
delete from control_room_plans         where service_date = '2026-12-27';
delete from control_room_images        where category = 'sermon' and data_url like 'https://calvaryhephzibah.co.uk/sermon-thumbnail-27-dec-2026.jpg%';
delete from cos_services               where service_date = '2026-12-27';

-- plan
insert into control_room_plans (service_date, notes) values ('2026-12-27', 'A Message of Hope (Pastor Shade Olatoye). Last Sunday of 2026. Praise: Trading My Sorrows medley (34th Anniversary order: Trading My Sorrows, Lord You Are Good, Friend of God, Every Praise); worship Let Praises Rise, Spirit Break Out, How Great Is Our God; keys TBC. Reading 1 Corinthians 15:14-58 KJV (sent as 25:14-58, chapter to confirm). To confirm: passage, reader, offering slot, offering and closing songs, benediction.');

-- songs (lyrics resolve from earlier plans / library; Let Praises Rise starts at the verse, spoken ad-libs dropped)
with p as (select id from control_room_plans where service_date = '2026-12-27'),
s(pos, title, section) as (values
  (1,'Trading My Sorrows','praise'),
  (2,'Lord You Are Good','praise'),
  (3,'Friend of God','praise'),
  (4,'Every Praise','praise'),
  (5,'Let Praises Rise','worship'),
  (6,'Spirit Break Out','worship'),
  (7,'How Great Is Our God','worship')),
r as (select s.*, coalesce(
         (select i2.slides from control_room_plan_items i2
            join control_room_plans p2 on p2.id = i2.plan_id
           where lower(i2.title) = lower(s.title) and i2.kind = 'song'
             and p2.service_date < '2026-12-27'
             and i2.slides::text not like '%to be added%'
           order by p2.service_date desc limit 1),
         (select cs.slides from control_room_songs cs where lower(cs.title) = lower(s.title)
             and cs.slides::text not like '%to be added%' limit 1),
         jsonb_build_array(jsonb_build_object('line1','[lyrics to be added]','line2', s.title))) as slides from s)
insert into control_room_plan_items (plan_id, position, kind, title, slides, section)
select p.id, r.pos, 'song', r.title,
       case when r.title = 'Let Praises Rise' and r.slides->0->>'line1' = 'Hallelujah'
            then replace((r.slides - 0 - 0 - 0)::text, ' (Anybody want that)', '')::jsonb
            else r.slides end,
       r.section
from p, r;

-- sermon image (ChatGPT final, v=2)
insert into control_room_images (name, category, data_url, width, height, media_type)
values ('Sermon · 27 Dec 2026 · A Message of Hope (Pastor Shade Olatoye)', 'sermon', 'https://calvaryhephzibah.co.uk/sermon-thumbnail-27-dec-2026.jpg?v=2', 1280, 720, 'image');

-- speakers
with p as (select id from control_room_plans where service_date = '2026-12-27'),
img as (select id from control_room_images where data_url like 'https://calvaryhephzibah.co.uk/sermon-thumbnail-27-dec-2026.jpg%' limit 1),
sp(pos, role, name, notes) as (values
  (1,'Welcome & Bible Reading','Pastor Shade Olatoye',null),
  (2,'Opening Prayer','Sister Petty',null),
  (3,'Worship',null,'Worship Team · praise Trading My Sorrows medley (four parts); worship Let Praises Rise, Spirit Break Out, How Great Is Our God · keys TBC'),
  (4,'Communion','Pastor Shade Olatoye',null),
  (5,'Media Awareness','Pastor Kemi Ogungbenro',null),
  (6,'Announcements','Pastor Kemi Ogungbenro',null),
  (7,'Bible Reading',null,'1 Corinthians 15:14-58 · reader TBC'),
  (8,'Sermon','Pastor Shade Olatoye','A Message of Hope'),
  (9,'Closing Prayer','Brother Ernest Omoregie',null),
  (10,'Benediction',null,'TBC'))
insert into control_room_plan_speakers (plan_id, position, role, name, notes, image_id)
select p.id, sp.pos, sp.role, sp.name, sp.notes, case when sp.role = 'Sermon' then (select id from img) end
from p, sp;

-- Bible reading (KJV)
select cr_add_scripture_to_plan(p_service_date => '2026-12-27'::date, p_position => 100,
  p_book => '1 Corinthians', p_chapter => 15, p_verse_start => 14, p_verse_end => 58, p_section => 'reading', p_version => 'KJV');

-- Calvary OS service record
insert into cos_services (service_date, badge, preacher, sermon_title, sermon_subtitle, scripture, worship_leader,
                          order_of_service, songs, band, notes, thumbnail_url)
values ('2026-12-27', null, 'Pastor Shade Olatoye', 'A Message of Hope', null, '1 Corinthians 15:14-58', null,
 '[{"n": 1, "item": "Welcome & Bible Reading", "type": "normal", "assigned": "Pastor Shade Olatoye"}, {"n": 2, "item": "Opening Prayer", "type": "normal", "assigned": "Sister Petty"}, {"n": 3, "item": "Worship", "type": "normal", "assigned": "Worship Team"}, {"n": 4, "item": "Communion", "type": "normal", "assigned": "Pastor Shade Olatoye"}, {"n": 5, "item": "Media Awareness", "type": "normal", "assigned": "Pastor Kemi Ogungbenro"}, {"n": 6, "item": "Announcements", "type": "normal", "assigned": "Pastor Kemi Ogungbenro"}, {"n": 7, "item": "Bible Reading", "type": "highlight", "assigned": "TBC", "notes": "1 Corinthians 15:14-58 (KJV)"}, {"n": 8, "item": "Sermon · A Message of Hope", "type": "sermon", "assigned": "Pastor Shade Olatoye"}, {"n": 9, "item": "Closing Prayer", "type": "normal", "assigned": "Brother Ernest Omoregie"}, {"n": 10, "item": "Benediction", "type": "normal", "assigned": "TBC"}]'::jsonb,
 '[{"title": "Trading My Sorrows Medley: Trading My Sorrows / Lord You Are Good / Friend of God / Every Praise", "lyrics": null, "section": "Praise"}, {"title": "Let Praises Rise", "lyrics": null, "section": "Worship"}, {"title": "Spirit Break Out", "lyrics": null, "section": "Worship"}, {"title": "How Great Is Our God", "lyrics": null, "section": "Worship"}]'::jsonb, '[]'::jsonb,
 'A Message of Hope (Pastor Shade Olatoye). Last Sunday of 2026. Praise: Trading My Sorrows medley (34th Anniversary order: Trading My Sorrows, Lord You Are Good, Friend of God, Every Praise); worship Let Praises Rise, Spirit Break Out, How Great Is Our God; keys TBC. Reading 1 Corinthians 15:14-58 KJV (sent as 25:14-58, chapter to confirm). To confirm: passage, reader, offering slot, offering and closing songs, benediction.', 'https://calvaryhephzibah.co.uk/sermon-thumbnail-27-dec-2026.jpg?v=2');

notify pgrst, 'reload schema';

-- VERIFY
select (select count(*) from control_room_plan_items i join control_room_plans p on p.id=i.plan_id where p.service_date='2026-12-27' and kind='song') songs,
       (select count(*) from control_room_plan_items i join control_room_plans p on p.id=i.plan_id where p.service_date='2026-12-27' and kind<>'song') scripture,
       (select count(*) from control_room_plan_speakers s join control_room_plans p on p.id=s.plan_id where p.service_date='2026-12-27') speakers;
select i.title from control_room_plan_items i join control_room_plans p on p.id=i.plan_id
 where p.service_date='2026-12-27' and i.slides::text like '%to be added%';
