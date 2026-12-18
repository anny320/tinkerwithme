-- Allow the Course editor (admin.html) to save the Camps showcase.
--
-- Run once in Supabase → SQL Editor, after site-content.sql. Safe to re-run.
-- It widens the site_content key check to include 'camps' and seeds an empty
-- row. The home page (index.html) reads it through site_content_public('camps'),
-- which already returns any key's data as-is; no change needed there.
--
-- Until this runs, the Camps section still works from camps.json (the fallback);
-- this is only needed so edits in admin.html → Camps persist to Supabase.

alter table public.site_content drop constraint if exists site_content_key_check;
alter table public.site_content add constraint site_content_key_check
  check (key in ('courses', 'testimonials', 'posts', 'camps'));

insert into public.site_content (key, data)
  values ('camps', '{"camps": []}')
  on conflict (key) do nothing;
