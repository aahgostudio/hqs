-- 1223 임장 사진 완료 → 폴더 → 대표님·소장님 알림 → 홍보 현황 (편집창 비우고 붙여넣기)
alter table public.imjang add column if not exists folder text;                  -- 사진 모인 구글 드라이브 폴더 id
alter table public.imjang add column if not exists promo jsonb default '{}'::jsonb; -- 채널별 홍보: dabang·blog·insta·daangn·home = '' | draft | done
alter table public.imjang add column if not exists promo_at timestamptz;          -- [홍보 시작] 누른 때

-- ① 매물노트에 사진이 붙으면 그 매물 임장 요청을 자동으로 완료
create or replace function public.imjang_photo_done(p_token text, p_mm_id text, p_n int default 0, p_folder text default null)
returns int language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff := public._me(p_token); n int;
begin
  update public.imjang set status = 'done', done_at = now(), photos = greatest(coalesce(photos, 0), coalesce(p_n, 0)),
         folder = coalesce(nullif(p_folder, ''), folder)
   where mm_id = p_mm_id and req_staff = s.id::text and status = 'open';
  get diagnostics n = row_count; return n;
end $$;
grant execute on function public.imjang_photo_done(text, text, int, text) to anon, authenticated;

-- ② 관리자(소장님 등) 폰 알림 등록
create or replace function public.push_subscribe_mgr(p_sub jsonb, p_ua text default null) returns text
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_admin() or coalesce(p_sub->>'endpoint', '') = '' then raise exception 'admin_only'; end if;
  insert into public.push_subs (endpoint, who, sub, ua) values (p_sub->>'endpoint', 'mgr:' || auth.uid()::text, p_sub, left(p_ua, 200))
    on conflict (endpoint) do update set who = excluded.who, sub = excluded.sub, ua = excluded.ua, created_at = now();
  return 'ok';
end $$;
revoke all on function public.push_subscribe_mgr(jsonb, text) from anon;
grant execute on function public.push_subscribe_mgr(jsonb, text) to authenticated;

-- ③ 임장이 '완료'로 바뀌면 대표님 + 원경 소장님 폰으로 알림
create or replace function private.on_imjang_done() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare b text := 'https://team.earningplace.kr/hq/'; t text; msgs jsonb := '[]'::jsonb; subs jsonb;
begin
  if new.status <> 'done' or old.status = 'done' then return new; end if;
  t := new.addr || coalesce(' ' || new.unit, '') || case when coalesce(new.photos, 0) > 0 then ' · ' || new.photos || '장' else '' end;
  subs := (select jsonb_agg(sub) from public.push_subs where who = 'boss');
  if subs is not null then msgs := msgs || jsonb_build_array(jsonb_build_object('subs', subs, 'title', '📷 사진 들어왔어요', 'body', t, 'tag', 'imjang-' || new.id, 'url', b || '#hqhome')); end if;
  subs := (select jsonb_agg(p.sub) from public.push_subs p join public.admins a on p.who = 'mgr:' || a.user_id::text where a.name like '%원경%');
  if subs is not null then msgs := msgs || jsonb_build_array(jsonb_build_object('subs', subs, 'title', '📷 사진 들어왔어요', 'body', t, 'tag', 'imjang-' || new.id, 'url', b || '#wlabel')); end if;
  if jsonb_array_length(msgs) > 0 then perform private.push_send(msgs); end if;
  return new;
exception when others then return new;   -- 알림이 실패해도 완료 저장은 그대로
end $$;
drop trigger if exists imjang_done_push on public.imjang;
create trigger imjang_done_push after update of status on public.imjang for each row execute function private.on_imjang_done();

notify pgrst, 'reload schema';
select 'ok' as result;
