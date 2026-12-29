-- ============================================================
--  어닝플레이스 HQ 업데이트 v48 (2026-12-29)
--  🏷 아고셀렉트 (상품 셀렉트 → 주문 → 거래처)
--  · ago_products : 셀렉트한 상품 (지금은 SELECT 01 타일만, 박스당 공급가·납품가·소비자가, '왜 골랐냐면')
--  · ago_orders   : 주문 (오프라인 납품 / 온라인 스토어 / 온라인 홈페이지) · 문의 → 견적 → 발주 → 배송 → 수금 → 완료
--  · ago_clients  : 거래처 (인테리어 업체 등) · 연락 예정 / 미팅 / 거래중 / 보류
--  · 대표님 전용 (관리자 HQS 화면에는 안 보임) · 사진은 기존 select 버킷을 같이 씀
-- ============================================================
create table if not exists public.ago_products (
  id          bigint generated always as identity primary key,
  code        text,                                   -- S01-001
  line        text not null default '타일',            -- 상품군 (지금은 타일만)
  name        text not null,
  spec        text,                                   -- 600×600 · 9mm
  per_box     numeric,                                -- 1박스 장수
  m2_box      numeric,                                -- 1박스 ㎡
  supplier    text,                                   -- 공급처 (내부용)
  cost        int,                                    -- 박스당 공급가 (내부용)
  b2b_price   int,                                    -- 박스당 납품가 (업체)
  price       int,                                    -- 박스당 소비자가
  why         text,                                   -- 왜 골랐냐면
  checks      jsonb not null default '{}'::jsonb,     -- {seen:true, used:true, compared:true}
  pick        boolean not null default false,         -- AAHGO PICK
  web         boolean not null default false,         -- 홈페이지에 올림
  store_url   text,                                   -- 스마트스토어 상품 주소
  status      text not null default '준비',            -- 준비 / 판매중 / 중지
  photos      jsonb not null default '[]'::jsonb,
  memo        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create table if not exists public.ago_clients (
  id          bigint generated always as identity primary key,
  name        text not null,
  area        text,
  kind        text,                                   -- 아파트 리모델링 / 상가 인테리어 / 욕실 …
  person      text,
  phone       text,
  status      text not null default '연락 예정',        -- 연락 예정 / 미팅 / 거래중 / 보류
  next_on     date,                                   -- 다음 연락일
  memo        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create table if not exists public.ago_orders (
  id          bigint generated always as identity primary key,
  code        text,                                   -- T-2701-001
  channel     text not null default '오프라인',         -- 오프라인 / 스토어 / 홈페이지
  client_id   bigint references public.ago_clients(id) on delete set null,
  client_name text,                                   -- 개인 고객이나 거래처 없이 받을 때
  site        text,                                   -- 현장 주소
  items       jsonb not null default '[]'::jsonb,     -- [{pid, name, box, cost, price}]
  ship_fee    int not null default 0,                 -- 고객에게 받은 배송비
  ship_cost   int not null default 0,                 -- 공급처에 낸 배송비
  deliver_on  date,
  stage       text not null default '문의',            -- 문의 / 견적 / 발주 / 배송 / 수금 / 완료
  paid        int not null default 0,                 -- 받은 돈 (계약금 + 잔금)
  proof       text,                                   -- 세금계산서 / 현금영수증 / 카드 / 없음
  memo        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.ago_products enable row level security;
alter table public.ago_clients  enable row level security;
alter table public.ago_orders   enable row level security;
drop policy if exists "owner_all" on public.ago_products;
drop policy if exists "owner_all" on public.ago_clients;
drop policy if exists "owner_all" on public.ago_orders;
create policy "owner_all" on public.ago_products for all to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "owner_all" on public.ago_clients  for all to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "owner_all" on public.ago_orders   for all to authenticated using (public.is_owner()) with check (public.is_owner());
grant select, insert, update, delete on public.ago_products, public.ago_clients, public.ago_orders to authenticated;

create or replace function public.hq_schema_version() returns int
language sql stable as $$ select greatest(48, 0) $$;

select '업데이트 완료 (v48) · 아고셀렉트' as result;
