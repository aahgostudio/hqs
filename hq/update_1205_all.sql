-- 1205 한 번에: 영업 DB 분리 · 협업 요청 · 실장 직급 · 일정 초대 · 참석 여부 (여러 번 실행해도 괜찮아요)

-- ===== update_sales_kind.sql =====
-- 1205z 영업 DB: 정기관리 / 일반 청소 분리
alter table public.sales_db add column if not exists kind text;          -- 'reg' 정기관리 · 'gen' 일반 청소 (비어 있으면 업종 보고 자동)
alter table public.sales_db add column if not exists expire_at date;     -- 정기: 지금 계약 만료일
alter table public.sales_db add column if not exists visits text;        -- 정기: 주 몇 회
alter table public.sales_db add column if not exists price int;          -- 정기: 월 단가(만원)
alter table public.sales_db add column if not exists due_at date;        -- 일반: 공사 끝나는 날

-- ===== update_collab.sql =====
-- 1205zh 협업 요청 (대표님 → 하진 레이블) · 희망 완료일 · 수락 · 완료 공유
create table if not exists public.collab_req (
  id bigserial primary key,
  staff_id uuid references public.staff(id),          -- 받는 레이블 (하진 실장)
  title text not null,
  body text,
  link text,
  due date,                                            -- 희망 완료일
  urgent boolean not null default false,
  status text not null default 'sent' check (status in ('sent','accepted','done','closed')),
  accepted_at timestamptz, done_at timestamptz, done_note text, closed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.collab_req enable row level security;
drop policy if exists admin_all on public.collab_req;
create policy admin_all on public.collab_req for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 보내면 바로 그 사람 1:1 대화방에 알림 (알림톡 규칙 그대로)
create or replace function private.on_collab_new() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare rid bigint;
begin
  if new.staff_id is null then return null; end if;
  rid := private.jn_dm(new.staff_id);
  insert into public.chat_messages (room_id, staff_id, body)
  values (rid, null, '[협업 요청] ' || new.title || E'\n'
          || coalesce('희망 완료일 ' || private.jn_day(new.due), '') || case when new.urgent then ' · 급함' else '' end || E'\n'
          || 'HQS 하진 레이블에서 수락해 주세요');
  return null;
end $$;
drop trigger if exists collab_new on public.collab_req;
create trigger collab_new after insert on public.collab_req for each row execute function private.on_collab_new();

-- 매일 아침 9시: 내일이 희망 완료일인데 아직 안 끝난 요청 → 한 번 더 알림
create or replace function private.collab_remind() returns int
language plpgsql security definer set search_path = public, private as $$
declare r record; n int := 0;
begin
  for r in select * from public.collab_req where status in ('sent','accepted') and due = public._today() + 1 and staff_id is not null loop
    insert into public.chat_messages (room_id, staff_id, body)
    values (private.jn_dm(r.staff_id), null, '[내일 희망 완료일] ' || r.title || E'\n' || private.jn_day(r.due));
    n := n + 1;
  end loop;
  return n;
end $$;
select cron.unschedule('collab_remind') where exists (select 1 from cron.job where jobname = 'collab_remind');
select cron.schedule('collab_remind', '0 0 * * *', 'select private.collab_remind()');   -- UTC 0시 = 한국 아침 9시
revoke all on function private.on_collab_new(), private.collab_remind() from public, anon, authenticated;

-- ===== update_mgr_role.sql =====
-- 1205zl 김하진 · 신봉진 직급을 '실장'으로 (단가 레벨은 그대로 · 앱이 다시 '팀장'으로 덮어쓰지 않게 고침)
update public.staff set role = '실장' where name in ('김하진', '신봉진');

-- ===== update_ev_invite.sql =====
-- 1205zn 내 일정에 직원 초대 (회의·교육) — 초대받은 사람 일정에 복사본 · 1:1 대화로 알림
alter table public.events add column if not exists grp text;
alter table public.events add column if not exists invite uuid[];
create index if not exists events_grp on public.events (grp);

create or replace function private.on_ev_invite() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  if new.staff_id is null or new.grp is null or new.show_boss then return null; end if;
  insert into public.chat_messages (room_id, staff_id, body)
  values (private.jn_dm(new.staff_id), null, '[일정 초대] ' || new.kind || ' · ' || new.title || E'\n'
          || private.jn_day(new.ev_date) || coalesce(' ' || to_char(new.ev_time, 'HH24:MI'), '') || E'\n' || '내 일정에 넣어뒀어요');
  return null;
end $$;
drop trigger if exists ev_invite on public.events;
create trigger ev_invite after insert on public.events for each row execute function private.on_ev_invite();
revoke all on function private.on_ev_invite() from public, anon, authenticated;

-- ===== update_ev_rsvp.sql =====
-- 1205zo 초대한 일정 참석 여부 (직원: 참석 / 불참 → 대표님 일정판에 표시)
alter table public.events add column if not exists rsvp text check (rsvp in ('yes','no'));
alter table public.events add column if not exists rsvp_at timestamptz;
alter table public.events add column if not exists rsvp_note text;

create or replace function public.staff_ev_rsvp(p_token text, p_id bigint, p_ans text, p_note text default null) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff := public._me(p_token);
begin
  if s.id is null or p_ans not in ('yes','no') then raise exception 'no'; end if;
  update public.events set rsvp = p_ans, rsvp_at = now(), rsvp_note = nullif(trim(coalesce(p_note, '')), '')
   where id = p_id and staff_id = s.id and grp is not null;
  return found;
end $$;
grant execute on function public.staff_ev_rsvp(text, bigint, text, text) to anon, authenticated;

-- 직원 일정판(staff_board)이 초대 표시·응답을 같이 보내도록 (지금 DB 함수를 읽어서 한 줄만 고침)
do $$
declare d text; n text; f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace where ns.nspname = 'public' and p.proname = 'staff_board' loop
    d := pg_get_functiondef(f);
    if position('''rsvp''' in d) > 0 then continue; end if;
    n := replace(d, '''gcal'', e.to_gcal)', '''gcal'', e.to_gcal, ''grp'', e.grp, ''rsvp'', e.rsvp)');
    if n = d then raise exception '고칠 자리를 못 찾았어요 — 클로에게 알려주세요'; end if;
    execute n;
  end loop;
end $$;

notify pgrst, 'reload schema';
select 'ok · 한 번에 완료' as 결과,
  (select role from public.staff where name = '김하진' limit 1) as 하진_직급,
  (select bool_and(position('''rsvp''' in pg_get_functiondef(p.oid)) > 0) from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace where ns.nspname = 'public' and p.proname = 'staff_board') as 직원일정판_적용;
