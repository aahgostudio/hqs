-- 1212 중개 도구 (원경 레이블 · 리츠부동산 같이): 손님 · 계약 일정 · 광고 현황 · 소장님 요청
create table if not exists public.bk_client (
  id bigserial primary key,
  name text not null, phone text,
  kind text,                       -- 매매 · 전세 · 월세
  areas text,                      -- 원하는 동네 (쉼표로)
  price_max int, dep_max int, rent_max int,   -- 만원 (매매·전세 금액 / 월세 보증금·월세)
  size_min numeric,                -- 평
  move_in text, memo text,
  next_at date, last_at date, status text default '진행',   -- 진행 · 계약 · 종료
  added_by text, created_at timestamptz default now()
);
create table if not exists public.bk_deal (
  id bigserial primary key,
  mm_id text, title text not null, kind text, client_id bigint,
  contract_at date, mid_at date, bal_at date, fix_at date,
  fee int,                         -- 중개보수 (만원)
  checks jsonb not null default '{}',
  status text default '진행',      -- 진행 · 완료
  settled boolean default false,   -- 대표님이 정산(계약)에 넣었는지
  memo text, added_by text, created_at timestamptz default now()
);
create table if not exists public.bk_ad (
  mm_id text primary key,
  dabang smallint default 0, blog smallint default 0, insta smallint default 0, danggn smallint default 0,   -- 0 ❌ · 1 🟡 · 2 ✅
  updated_at timestamptz default now()
);
create table if not exists public.bk_req (
  id bigserial primary key,
  kind text, title text not null, body text, amount int, due date,
  status text default '요청',      -- 요청 · 처리 중 · 승인 · 완료 · 반려
  reply text, who text, created_at timestamptz default now(), updated_at timestamptz default now()
);
do $$ declare t text; begin
  foreach t in array array['bk_client','bk_deal','bk_ad','bk_req'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "admin_all" on public.%I', t);
    execute format('create policy "admin_all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop; end $$;

-- 소장님 요청 → 대표님 1:1 대화방에 알림 (소장님이 보낸 말로)
create or replace function private.on_bk_req() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare sid uuid;
begin
  select id into sid from public.staff where name = new.who limit 1;
  if sid is null then return null; end if;
  insert into public.chat_messages (room_id, staff_id, body)
  values (private.jn_dm(sid), sid, '[요청 · ' || coalesce(new.kind, '기타') || '] ' || new.title
          || coalesce(E'\n' || to_char(new.amount, 'FM999,999,999') || '원', '') || coalesce(E'\n희망 ' || private.jn_day(new.due), ''));
  return null;
end $$;
drop trigger if exists bk_req_new on public.bk_req;
create trigger bk_req_new after insert on public.bk_req for each row execute function private.on_bk_req();

-- 계약 날짜 하루 전 아침 9시: 원경 소장님 대화방에 알림
create or replace function private.bk_deal_remind() returns int
language plpgsql security definer set search_path = public, private as $$
declare r record; n int := 0; sid uuid; w text;
begin
  select id into sid from public.staff where name = '조원경' limit 1;
  if sid is null then return 0; end if;
  for r in select * from public.bk_deal where status = '진행'
           and public._today() + 1 in (contract_at, mid_at, bal_at, fix_at) loop
    w := case public._today() + 1 when r.contract_at then '계약' when r.mid_at then '중도금' when r.bal_at then '잔금' else '확정일자' end;
    insert into public.chat_messages (room_id, staff_id, body)
    values (private.jn_dm(sid), null, '[내일 ' || w || '] ' || r.title || E'\n' || private.jn_day(public._today() + 1));
    n := n + 1;
  end loop;
  return n;
end $$;
select cron.unschedule('bk_deal_remind') where exists (select 1 from cron.job where jobname = 'bk_deal_remind');
select cron.schedule('bk_deal_remind', '1 0 * * *', 'select private.bk_deal_remind()');   -- UTC 0시 1분 = 한국 아침 9시

notify pgrst, 'reload schema';
select 'ok' as result;
