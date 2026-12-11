-- 1212 원경 레이블: 정기관리 건물 수집(bld_raw) + 협업 요청 알림 문구를 레이블 공통으로
create table if not exists public.bld_raw (
  id bigserial primary key,
  name text not null, addr text,
  use_type text, scale text, mgr_type text,      -- 용도 · 규모 · 관리 주체
  contact text, phone text,
  clean_now text, expire_at date, memo text,     -- 지금 청소(업체·자체) · 계약 만료
  added_by text,                                  -- 올린 사람 (원경 · 대표)
  sent_at timestamptz, sales_id bigint,           -- 하진 영업으로 넘긴 날 · 영업 DB 번호
  created_at timestamptz default now()
);
alter table public.bld_raw enable row level security;
drop policy if exists "admin_all" on public.bld_raw;
create policy "admin_all" on public.bld_raw for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 협업 요청: 받는 사람 이름으로 안내 (하진 · 원경 둘 다)
create or replace function private.on_collab_new() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare rid bigint;
begin
  if new.staff_id is null then return null; end if;
  rid := private.jn_dm(new.staff_id);
  insert into public.chat_messages (room_id, staff_id, body)
  values (rid, null, '[협업 요청] ' || new.title || E'\n'
          || coalesce('희망 완료일 ' || private.jn_day(new.due), '') || case when new.urgent then ' · 급함' else '' end || E'\n'
          || 'HQS 레이블 탭에서 수락해 주세요');
  return null;
end $$;

notify pgrst, 'reload schema';
select 'ok' as result, (select count(*) from public.staff where name = '조원경') as "원경 소장님 직원 등록";
