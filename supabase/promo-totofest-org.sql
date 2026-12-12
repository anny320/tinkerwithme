-- ============================================================================
-- Make Totofest a "school" group: everyone who redeems TOTOFEST26 joins a
-- Totofest org, so they show up as one roster in teach.html → Schools →
-- Totofest → Open dashboard (on top of the 1-month Club membership the code
-- already grants). Run this WHOLE file once in the Supabase SQL editor.
-- Safe to re-run. Requires promo-codes.sql + school-licensing.sql.
-- ============================================================================

-- 1) Let a promo code optionally belong to an org.
alter table public.lms_promo_codes add column if not exists org_id uuid references public.lms_orgs(id);

-- 2) The Totofest org (shows up in teach.html → Schools).
insert into public.lms_orgs (name, slug, kind, tier, seats_purchased, kits_included)
values ('Totofest', 'totofest', 'other', 'starter', 100, false)
on conflict (slug) do update set name = excluded.name;

-- 3) Point TOTOFEST26 at it.
update public.lms_promo_codes
set org_id = (select id from public.lms_orgs where slug = 'totofest')
where code = 'TOTOFEST26';

-- 4) Redeeming also adds the kid to the org — best-effort, never blocking the
--    membership grant if the org step fails for any reason.
create or replace function public.lms_redeem_promo(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare pc public.lms_promo_codes; uid text := lms_uid(); base timestamptz; nm text;
begin
  if uid is null then raise exception 'Please sign in first.'; end if;
  select * into pc from public.lms_promo_codes where code = upper(trim(p_code));
  if pc.code is null then raise exception 'That code is not valid.'; end if;
  if pc.expires_at is not null and pc.expires_at < now() then raise exception 'That code has expired.'; end if;

  if exists (select 1 from public.lms_promo_redemptions r where r.code = pc.code and r.user_id = uid) then
    return json_build_object('ok', true, 'tier', pc.tier, 'months', pc.months, 'note', 'already redeemed');
  end if;
  if pc.used_count >= pc.max_uses then raise exception 'That code has already been used up.'; end if;

  select greatest(now(), coalesce(expires_at, now())) into base
    from public.lms_memberships where user_id = uid;
  base := coalesce(base, now());

  insert into public.lms_memberships (user_id, tier, status, cycle, expires_at)
    values (uid, pc.tier, 'active', 'monthly', base + (pc.months || ' months')::interval)
  on conflict (user_id) do update set
    tier = excluded.tier, status = 'active', cycle = 'monthly',
    expires_at = greatest(now(), coalesce(public.lms_memberships.expires_at, now())) + (pc.months || ' months')::interval,
    updated_at = now();

  insert into public.lms_promo_redemptions (code, user_id) values (pc.code, uid);
  update public.lms_promo_codes set used_count = used_count + 1 where code = pc.code;

  -- Group them under the org (best-effort).
  if pc.org_id is not null then
    begin
      select full_name into nm from public.lms_profiles where user_id = uid;
      insert into public.lms_org_members (org_id, user_id, role, display_name)
      values (pc.org_id, uid, 'learner', nm)
      on conflict (org_id, user_id) do nothing;
    exception when others then null;
    end;
  end if;

  return json_build_object('ok', true, 'tier', pc.tier, 'months', pc.months);
end $$;
revoke all on function public.lms_redeem_promo(text) from public, anon;
grant execute on function public.lms_redeem_promo(text) to authenticated;

-- 5) Backfill anyone who redeemed before this file was run.
insert into public.lms_org_members (org_id, user_id, role, display_name)
select c.org_id, r.user_id, 'learner', p.full_name
from public.lms_promo_redemptions r
join public.lms_promo_codes c on c.code = r.code
left join public.lms_profiles p on p.user_id = r.user_id
where c.code = 'TOTOFEST26' and c.org_id is not null
on conflict (org_id, user_id) do nothing;

-- Check who's in the Totofest group:
--   select m.user_id, m.display_name, pr.email
--   from lms_org_members m
--   join lms_orgs o on o.id = m.org_id and o.slug = 'totofest'
--   left join lms_profiles pr on pr.user_id = m.user_id
--   order by m.created_at;
