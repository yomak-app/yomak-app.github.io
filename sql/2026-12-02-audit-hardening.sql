-- YOMAK security audit hardening, 2026-12-02: remove anonymous read access to user/social data.
-- All app reads happen after Pi login via sb(), which always attaches the user's access token.
-- Only policy roles change (TO authenticated); USING logic untouched. market_cache stays public
-- (weather/rates/gold cache read via bare apikey fetch with graceful fallback).
do $$
declare r record;
begin
  for r in select tablename, policyname from pg_policies
           where schemaname='public' and cmd='SELECT'
             and (roles @> '{anon}' or roles @> '{public}')
             and tablename <> 'market_cache'
  loop
    execute format('alter policy %I on public.%I to authenticated', r.policyname, r.tablename);
  end loop;
end $$;

-- Storage: stop anonymous enumeration of chat-media, post-images, reels buckets.
-- Object GETs on public buckets are unaffected, so <img>/<video> playback keeps working.
alter policy "chatmedia read" on storage.objects to authenticated;
alter policy "pi read" on storage.objects to authenticated;
alter policy "reels read files" on storage.objects to authenticated;
