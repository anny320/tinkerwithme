-- ============================================================================
-- 3D pinout diagrams for premium lessons
-- ----------------------------------------------------------------------------
-- Free Arduino lessons already carry a `diagram` id in kids_content.json, and
-- course.html turns that into an interactive 3D wiring build (assets/pinout3d.js)
-- with the flat SVG as a fallback.
--
-- Premium lessons come from the database, not kids_content.json, so they need a
-- place to carry that same id. This migration:
--   (1) adds a `diagram` column to lms_lessons, and
--   (2) returns it from the lms_lesson RPC (the only change to the function).
--
-- Then set `diagram` on each premium lesson to the id of the build you want
-- (see the UPDATE examples at the bottom). The id must match:
--   - a build authored in assets/pinout3d.js  -> shows the 3D viewer, or
--   - just an assets/wiring/<id>.svg file       -> shows that flat SVG.
-- An unknown id simply shows nothing, so this is safe to run before the builds
-- exist. Idempotent: safe to run more than once.
-- ============================================================================

-- (1) The column. Empty string = no diagram (the default, unchanged behaviour).
alter table public.lms_lessons
  add column if not exists diagram text not null default '';

-- (2) Return it from lms_lesson. This is the current function with one new field
--     ('diagram', l.diagram) added; everything else is unchanged.
create or replace function public.lms_lesson(p_lesson uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare l lms_lessons; p lms_progress;
begin
  select * into l from lms_lessons where id = p_lesson;
  if not found or not lms_can_open_lesson(l.id) then raise exception 'You don''t have access to this lesson.'; end if;
  select * into p from lms_progress where user_id = lms_uid() and lesson_id = l.id;
  return json_build_object(
    'id', l.id, 'course_id', l.course_id, 'section', l.section, 'title', l.title, 'body', l.body, 'kid_body', l.kid_body, 'video_url', l.video_url,
    'diagram', l.diagram,
    'quiz', coalesce((select json_agg(json_build_object('q', q->>'q', 'options', q->'options') order by n)
                      from jsonb_array_elements(l.quiz) with ordinality as t(q, n)), '[]'::json),
    'done', p.completed_at is not null, 'quiz_score', p.quiz_score, 'quiz_total', p.quiz_total);
end $$;

-- ----------------------------------------------------------------------------
-- (3) Point premium lessons at a build. Edit these to match your lesson titles.
--     Each statement is scoped to one course by slug, and one lesson by a title
--     match, so it only touches the row you mean. Run `select` first to check.
--
--     Available 3D builds right now (more are being added):
--       robot-arm-claw-1   -> Robot Arm & Claw, session 1 (3 servos + joystick)
--
--     Available flat SVGs (no 3D yet) live in assets/wiring/, e.g.
--       self-driving-car-1, smart-home-builder-1, iot-garden-monitor-1, ...
-- ----------------------------------------------------------------------------

-- Preview which lesson this will match before you update it:
--   select l.id, l.title
--   from public.lms_lessons l
--   join public.lms_courses c on c.id = l.course_id
--   where c.slug = 'robot-arm-claw' and l.title ilike '%build%wire%';

-- Robot Arm & Claw — session 1 (build & wire):
update public.lms_lessons l
set diagram = 'robot-arm-claw-1'
from public.lms_courses c
where l.course_id = c.id
  and c.slug = 'robot-arm-claw'
  and l.title ilike '%build%wire%';

-- Add more as builds land, e.g.:
-- update public.lms_lessons l set diagram = 'self-driving-car-1'
--   from public.lms_courses c
--   where l.course_id = c.id and c.slug = 'self-driving-car' and l.title ilike '%wire%';
