-- Site-wide search over courses and lessons.
--
-- Run once in Supabase → SQL Editor, after lms.sql. Creates lms_search(), an
-- anon-readable function the search page (search.html) calls. Safe to re-run.
--
-- Privacy: it searches every PUBLISHED course's title/summary/description and
-- every lesson title, but it only reads (and returns a snippet of) a lesson's
-- BODY when that lesson is a free preview or the course is free (price 0). Paid
-- lesson bodies are never searched or returned — a title match on a paid lesson
-- still shows, but with no body text.

create or replace function public.lms_search(p_q text)
returns json language sql stable security definer set search_path = public as $$
  with needle as (
    select
      trim(p_q) as q,
      '%' || replace(replace(replace(coalesce(trim(p_q), ''), '\', '\\'), '%', '\%'), '_', '\_') || '%' as pat
  )
  select coalesce(json_agg(row_to_json(r) order by r.rank desc, r.title), '[]'::json)
  from (
    -- Courses
    select 'course' as kind, c.slug, c.title,
           left(c.summary, 180) as snippet, null::uuid as lesson_id, 3 as rank
    from public.lms_courses c, needle n
    where char_length(n.q) >= 2 and c.is_published
      and (c.title ilike n.pat escape '\'
        or c.summary ilike n.pat escape '\'
        or c.description ilike n.pat escape '\')
    union all
    -- Lessons
    select 'lesson' as kind, c.slug, l.title,
           case
             when (l.is_preview or c.price_kes = 0) then
               left(regexp_replace(
                      regexp_replace(l.body, chr(96)||chr(96)||chr(96)||'[a-z]*', ' ', 'g'),  -- drop code fences
                      '[#*`>|_\-]+', ' ', 'g'),                                                -- drop markdown marks
                    180)
             else 'In course: ' || c.title
           end as snippet,
           l.id as lesson_id,
           case when l.title ilike n.pat escape '\' then 2 else 1 end as rank
    from public.lms_lessons l
    join public.lms_courses c on c.id = l.course_id, needle n
    where char_length(n.q) >= 2 and c.is_published
      and (l.title ilike n.pat escape '\'
        or ((l.is_preview or c.price_kes = 0) and l.body ilike n.pat escape '\'))
  ) r;
$$;

grant execute on function public.lms_search(text) to anon, authenticated;
