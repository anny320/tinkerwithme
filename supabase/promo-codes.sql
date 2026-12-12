-- ============================================================================
-- Promo / trial codes — a simple self-service code that grants a time-boxed
-- membership (e.g. a free month for a workshop or event). This is separate
-- from the school seat codes in school-licensing.sql (those are org/seat based).
--
-- Run this WHOLE file once in the Supabase SQL editor. Re-running is safe.
-- To make or change a code, edit the INSERT at the bottom and re-run it.
-- ============================================================================

-- A code and its terms. Reachable only through the SECURITY DEFINER RPC below.
create table if not exists public.lms_promo_codes (
  code        text primary key,
  tier        text not null default 'club'  check (tier in ('club', 'premium')),
  months      int  not null default 1       check (months between 1 and 12),
  max_uses    int  not null default 1       check (max_uses >= 1),
  used_count  int  not null default 0,
  expires_at  timestamptz,                  -- redemption window (NOT the access length)
  note        text,
  created_at  timestamptz not null default now()
);
alter table public.lms_promo_codes enable row level security;
revoke all on public.lms_promo_codes from anon, authenticated;

-- One row per learner per code, so each kid can only use a code once.
create table if not exists public.lms_promo_redemptions (
  code        text not null references public.lms_promo_codes(code) on delete cascade,
  user_id     text not null,
  redeemed_at timestamptz not null default now(),
  primary key (code, user_id)
);
alter table public.lms_promo_redemptions enable row level security;
revoke all on public.lms_promo_redemptions from anon, authenticated;

-- Redeem: any signed-in learner → grants a `months`-month membership of `tier`.
-- Idempotent per learner; respects max_uses and the redemption window.
create or replace function public.lms_redeem_promo(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare pc public.lms_promo_codes; uid text := lms_uid(); base timestamptz;
begin
  if uid is null then raise exception 'Please sign in first.'; end if;
  select * into pc from public.lms_promo_codes where code = upper(trim(p_code));
  if pc.code is null then raise exception 'That code is not valid.'; end if;
  if pc.expires_at is not null and pc.expires_at < now() then raise exception 'That code has expired.'; end if;

  -- Already redeemed by this learner? Succeed quietly (idempotent).
  if exists (select 1 from public.lms_promo_redemptions r where r.code = pc.code and r.user_id = uid) then
    return json_build_object('ok', true, 'tier', pc.tier, 'months', pc.months, 'note', 'already redeemed');
  end if;
  if pc.used_count >= pc.max_uses then raise exception 'That code has already been used up.'; end if;

  -- Extend from the later of now or any existing expiry, so it stacks politely.
  select greatest(now(), coalesce(expires_at, now())) into base
    from public.lms_memberships where user_id = uid;
  base := coalesce(base, now());

  insert into public.lms_memberships (user_id, tier, status, cycle, expires_at)
    values (uid, pc.tier, 'active', 'monthly', base + (pc.months || ' months')::interval)
  on conflict (user_id) do update set
    tier       = excluded.tier,
    status     = 'active',
    cycle      = 'monthly',
    expires_at = greatest(now(), coalesce(public.lms_memberships.expires_at, now())) + (pc.months || ' months')::interval,
    updated_at = now();

  insert into public.lms_promo_redemptions (code, user_id) values (pc.code, uid);
  update public.lms_promo_codes set used_count = used_count + 1 where code = pc.code;

  return json_build_object('ok', true, 'tier', pc.tier, 'months', pc.months);
end $$;
revoke all on function public.lms_redeem_promo(text) from public, anon;
grant execute on function public.lms_redeem_promo(text) to authenticated;

-- ── The code for the kids ────────────────────────────────────────────────────
-- TOTOFEST26 → 1 month of Club access, up to 100 kids, redeemable for 14 days.
-- (Change expires_at / max_uses / tier / months here and re-run to adjust.)
insert into public.lms_promo_codes (code, tier, months, max_uses, expires_at, note)
values ('TOTOFEST26', 'club', 1, 100, now() + interval '14 days', 'Totofest kids — 1 free month of Club access')
on conflict (code) do update set
  tier = excluded.tier, months = excluded.months, max_uses = excluded.max_uses,
  expires_at = excluded.expires_at, note = excluded.note;

-- Handy checks:
--   select code, tier, months, used_count, max_uses, expires_at from lms_promo_codes;
--   select * from lms_promo_redemptions order by redeemed_at desc;
