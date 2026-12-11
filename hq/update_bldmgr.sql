-- 1212 리츠종합클린 › 건물관리: 정기관리 계약 + 월 정산(청구·계산서·입금)
create table if not exists public.bm_contract (
  id bigserial primary key,
  name text not null, addr text,
  scope text, visits text,          -- 범위(공용부 계단·복도) · 주 몇 회
  price int,                        -- 월 단가 (원)
  bill_day int,                     -- 매월 청구일 (0 = 말일)
  start_at date, end_at date,
  mgr_type text, contact text, phone text,
  job_key text,                     -- 일정판 현장 이름에 들어가는 말 (인건비 자동 계산용)
  owner_by text,                    -- 담당 (원경 · 대표)
  memo text, status text default '진행', sales_id bigint,
  created_at timestamptz default now()
);
create table if not exists public.bm_bill (
  id bigserial primary key,
  contract_id bigint references public.bm_contract(id) on delete cascade,
  ym text not null,                 -- 2026-12
  amount int, issued_at date, paid_at date, memo text,
  created_at timestamptz default now(),
  unique (contract_id, ym)
);
do $$ declare t text; begin
  foreach t in array array['bm_contract','bm_bill'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "admin_all" on public.%I', t);
    execute format('create policy "admin_all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop; end $$;
notify pgrst, 'reload schema';
select 'ok' as result;
