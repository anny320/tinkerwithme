-- ============================================================================
-- Promo banner for the online-courses page (learn.html), editable in
-- teach.html → Banner. Stored as a site_content row under key 'promo_banner'.
-- Run this WHOLE file once in the Supabase SQL editor. Re-running is safe.
-- ============================================================================

-- Allow the new site_content key (keep all the existing ones).
alter table public.site_content drop constraint if exists site_content_key_check;
alter table public.site_content add constraint site_content_key_check
  check (key in ('courses', 'testimonials', 'posts', 'group_quote_pricing', 'tinker_challenge', 'promo_banner'));

-- Seed the Totofest banner (active). Edit it any time in teach.html → Banner.
insert into public.site_content (key, data) values (
  'promo_banner',
  '{"active": true,
    "headline": "Totofest — a free month of courses!",
    "body": "Sign in and enter the code to unlock the Club courses free for a month.",
    "code": "TOTOFEST26",
    "cta_text": "Redeem code",
    "ends_at": "2026-12-20"}'::jsonb
)
on conflict (key) do update set data = excluded.data;
