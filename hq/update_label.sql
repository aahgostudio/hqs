-- 1130 하진 레이블: 이번 주 · 임장 요청 · 영업 DB — 편집창 비우고 붙여넣기
create table if not exists public.label_week (
  week date primary key,               -- 그 주 월요일
  sales_goal int default 15,
  priority text, memo text,
  updated_at timestamptz default now()
);
create table if not exists public.imjang (
  id bigserial primary key,
  addr text not null, unit text,
  due date, requested_by text, purpose text,
  needs text,                          -- 필요한 사진·확인 항목 (쉼표)
  link text,                           -- 매물노트 링크 (있으면)
  status text default 'open',          -- open · done · fail
  reason text, photos int default 0, done_at timestamptz,
  created_at timestamptz default now()
);
create table if not exists public.sales_db (
  id bigserial primary key,
  name text not null, addr text, contact text, phone text,
  last_at date, result text, next_at date,
  regular boolean default false,       -- 정기 안내 받기로 함
  note text,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
alter table public.label_week enable row level security;
alter table public.imjang enable row level security;
alter table public.sales_db enable row level security;
drop policy if exists "admin_all" on public.label_week; create policy "admin_all" on public.label_week for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin_all" on public.imjang;     create policy "admin_all" on public.imjang     for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin_all" on public.sales_db;   create policy "admin_all" on public.sales_db   for all to authenticated using (public.is_admin()) with check (public.is_admin());
notify pgrst, 'reload schema';
select 'ok' as result;
