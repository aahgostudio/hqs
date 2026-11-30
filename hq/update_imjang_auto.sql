-- 1130 임장 요청 자동화: 매물노트 저장 즉시 · 소장님 버튼 — 편집창 비우고 붙여넣기
alter table public.imjang add column if not exists mm_id text;        -- 매물노트 매물번호
alter table public.imjang add column if not exists source text;       -- auto(새 매물 자동) · button(직접 요청) · hq
alter table public.imjang add column if not exists req_staff text;    -- 요청한 직원 id (사진을 그 사람 매물노트로 넣을 때 씀)
alter table public.imjang add column if not exists memo text;
create unique index if not exists imjang_mm_open on public.imjang (mm_id) where mm_id is not null and status = 'open';

create or replace function public.imjang_from_maemul(
  p_token text, p_mm_id text, p_addr text, p_unit text, p_needs text,
  p_due date, p_memo text, p_source text, p_purpose text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff := public._me(p_token);
begin
  if coalesce(p_mm_id, '') = '' or coalesce(p_addr, '') = '' then raise exception 'need_addr'; end if;
  if exists (select 1 from public.imjang where mm_id = p_mm_id and status = 'open') then return 'already'; end if;
  insert into public.imjang (addr, unit, due, requested_by, purpose, needs, link, mm_id, source, req_staff, memo)
  values (p_addr, nullif(p_unit, ''), coalesce(p_due, public._today() + 3), s.name, nullif(p_purpose, ''),
          nullif(p_needs, ''), null, p_mm_id, coalesce(nullif(p_source, ''), 'button'), s.id::text, nullif(p_memo, ''));
  return 'ok';
end $$;
grant execute on function public.imjang_from_maemul(text, text, text, text, text, date, text, text, text) to anon, authenticated;

-- 매물노트에서 내 매물 임장 상태 보기
create or replace function public.imjang_for_maemul(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff := public._me(p_token);
begin
  return coalesce((select jsonb_object_agg(mm_id, jsonb_build_object('status', status, 'due', due, 'reason', reason))
    from (select distinct on (mm_id) mm_id, status, due, reason from public.imjang
           where mm_id is not null and req_staff = s.id::text order by mm_id, created_at desc) x), '{}'::jsonb);
end $$;
grant execute on function public.imjang_for_maemul(text) to anon, authenticated;
notify pgrst, 'reload schema';
select 'ok' as result;
