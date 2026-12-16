-- Ignore a learner in a group's stats (e.g. a teacher's own test account).
--
-- Run once in Supabase → SQL Editor, after school-licensing.sql. Safe to re-run.
-- Adds an `ignored` flag to org members, a staff-only toggle RPC, and updates
-- the dashboard / report / seat count to leave ignored learners out of the
-- numbers. Ignored learners still SHOW in the dashboard table (so you can
-- un-ignore them), they just don't count toward totals, averages or seats.

-- 1. The flag.
alter table public.lms_org_members
  add column if not exists ignored boolean not null default false;

-- 2. Staff toggles it from the school dashboard (star button).
create or replace function public.lms_org_set_ignored(p_org uuid, p_user text, p_ignored boolean)
returns text language plpgsql security definer set search_path = public as $$
begin
  if not lms_is_org_staff(p_org) then raise exception 'Not a teacher for this organization.'; end if;
  update lms_org_members set ignored = coalesce(p_ignored, false)
   where org_id = p_org and user_id = p_user and role = 'learner';
  return 'ok';
end;
$$;
grant execute on function public.lms_org_set_ignored(uuid, text, boolean) to authenticated;

-- 3. Seats: an ignored learner no longer holds a seat.
create or replace function public.lms_org_seats_used(p_org uuid)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from lms_org_members
  where org_id = p_org and role = 'learner' and not ignored;
$$;

-- 4. Dashboard: totals/averages/courses exclude ignored; the learner rows still
--    list everyone, each carrying an `ignored` flag the UI can show.
create or replace function public.lms_org_dashboard(p_org uuid default null)
returns json language plpgsql stable security definer set search_path = public as $$
declare oid uuid; org lms_orgs;
begin
  oid := coalesce(p_org, (select org_id from lms_org_members
                          where user_id = lms_uid() and role in ('owner','teacher')
                          order by created_at limit 1));
  if oid is null then raise exception 'You are not a teacher for any organization.'; end if;
  if not lms_is_org_staff(oid) then raise exception 'Not a teacher for this organization.'; end if;
  select * into org from lms_orgs where id = oid;

  return json_build_object(
    'org', json_build_object('id', org.id, 'name', org.name, 'kind', org.kind, 'tier', org.tier,
      'seats_purchased', org.seats_purchased, 'seats_used', lms_org_seats_used(oid),
      'seats_free', org.seats_purchased - lms_org_seats_used(oid),
      'seats_pending', (select count(*) from lms_org_pending where org_id = oid),
      'kits_included', org.kits_included, 'term_start', org.term_start, 'term_end', org.term_end),

    'summary', (
      with learners as (select user_id from lms_org_members where org_id = oid and role='learner' and not ignored),
      act as (
        select l.user_id,
          max(p.updated_at)                                        as last_active,
          count(*) filter (where p.completed_at is not null)       as lessons_done,
          count(distinct p.course_id) filter (where p.completed_at is not null) as courses_touched,
          avg(p.quiz_score::numeric / nullif(p.quiz_total,0)) filter (where p.quiz_total > 0) as quiz_ratio
        from learners l left join lms_progress p on p.user_id = l.user_id
        group by l.user_id
      )
      select json_build_object(
        'learners', (select count(*) from learners),
        'active_7d', (select count(*) from act where last_active > now() - interval '7 days'),
        'active_30d', (select count(*) from act where last_active > now() - interval '30 days'),
        'lessons_completed', (select coalesce(sum(lessons_done),0) from act),
        'avg_quiz_pct', (select round(100*avg(quiz_ratio)) from act where quiz_ratio is not null),
        'stuck', (select count(*) from act
                  where (last_active is null or last_active < now() - interval '14 days')
                  and coalesce(lessons_done,0) = 0)
      )
    ),

    'learners', (
      select coalesce(json_agg(r order by r->>'name'), '[]'::json) from (
        select json_build_object(
          'user_id', m.user_id,
          'name', coalesce(m.display_name, pr.email, m.user_id),
          'ignored', coalesce(m.ignored, false),
          'last_active', st.last_active,
          'lessons_done', coalesce(st.lessons_done,0),
          'courses_done', coalesce(st.courses_done,0),
          'avg_quiz_pct', case when st.quiz_ratio is not null then round(100*st.quiz_ratio) end,
          'stuck', (st.last_active is null or st.last_active < now() - interval '14 days') and coalesce(st.lessons_done,0)=0
        ) as r
        from lms_org_members m
        left join lms_profiles pr on pr.user_id = m.user_id
        left join lateral (
          select max(p.updated_at) as last_active,
                 count(*) filter (where p.completed_at is not null) as lessons_done,
                 count(distinct p.course_id) filter (where p.completed_at is not null) as courses_done,
                 avg(p.quiz_score::numeric / nullif(p.quiz_total,0)) filter (where p.quiz_total > 0) as quiz_ratio
          from lms_progress p where p.user_id = m.user_id
        ) st on true
        where m.org_id = oid and m.role = 'learner'
      ) s
    ),

    'courses', (
      select coalesce(json_agg(r order by r->>'title'), '[]'::json) from (
        select json_build_object(
          'course_id', c.id, 'title', c.title,
          'enrolled', count(distinct e.user_id),
          'completed_lessons', count(*) filter (where p.completed_at is not null),
          'avg_quiz_pct', case when avg(p.quiz_score::numeric/nullif(p.quiz_total,0)) filter (where p.quiz_total>0) is not null
                               then round(100*avg(p.quiz_score::numeric/nullif(p.quiz_total,0)) filter (where p.quiz_total>0)) end
        ) as r
        from lms_courses c
        join lms_enrollments e on e.course_id = c.id
          and e.user_id in (select user_id from lms_org_members where org_id = oid and role='learner' and not ignored)
        left join lms_progress p on p.course_id = c.id and p.user_id = e.user_id
        group by c.id, c.title
      ) s
    )
  );
end;
$$;

-- 5. Termly report: same exclusion.
create or replace function public.lms_org_report(
  p_org uuid, p_from date default null, p_to date default null
) returns json language plpgsql stable security definer set search_path = public as $$
declare oid uuid; org lms_orgs; dfrom timestamptz; dto timestamptz;
begin
  oid := coalesce(p_org, (select org_id from lms_org_members
                          where user_id = lms_uid() and role in ('owner','teacher')
                          order by created_at limit 1));
  if oid is null or not lms_is_org_staff(oid) then raise exception 'Not a teacher for this organization.'; end if;
  select * into org from lms_orgs where id = oid;
  dfrom := coalesce(p_from, org.term_start, (now() - interval '90 days')::date)::timestamptz;
  dto   := coalesce(p_to, org.term_end, now()::date)::timestamptz + interval '1 day';

  return json_build_object(
    'org', json_build_object('name', org.name, 'kind', org.kind, 'tier', org.tier,
      'seats_purchased', org.seats_purchased, 'seats_used', lms_org_seats_used(oid)),
    'window', json_build_object('from', dfrom::date, 'to', (dto - interval '1 day')::date),
    'activation_pct', case when org.seats_purchased > 0
      then round(100.0 * lms_org_seats_used(oid) / org.seats_purchased) else null end,
    'lessons_completed', (select count(*) from lms_progress p
      where p.user_id in (select user_id from lms_org_members where org_id=oid and role='learner' and not ignored)
      and p.completed_at between dfrom and dto),
    'active_learners', (select count(distinct p.user_id) from lms_progress p
      where p.user_id in (select user_id from lms_org_members where org_id=oid and role='learner' and not ignored)
      and p.updated_at between dfrom and dto),
    'avg_quiz_pct', (select round(100*avg(p.quiz_score::numeric/nullif(p.quiz_total,0)))
      from lms_progress p
      where p.user_id in (select user_id from lms_org_members where org_id=oid and role='learner' and not ignored)
      and p.quiz_total > 0 and p.updated_at between dfrom and dto),
    'courses_started', (select count(distinct p.course_id) from lms_progress p
      where p.user_id in (select user_id from lms_org_members where org_id=oid and role='learner' and not ignored)
      and p.updated_at between dfrom and dto)
  );
end;
$$;
