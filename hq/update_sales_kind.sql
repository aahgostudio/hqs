-- 1205z 영업 DB: 정기관리 / 일반 청소 분리
alter table public.sales_db add column if not exists kind text;          -- 'reg' 정기관리 · 'gen' 일반 청소 (비어 있으면 업종 보고 자동)
alter table public.sales_db add column if not exists expire_at date;     -- 정기: 지금 계약 만료일
alter table public.sales_db add column if not exists visits text;        -- 정기: 주 몇 회
alter table public.sales_db add column if not exists price int;          -- 정기: 월 단가(만원)
alter table public.sales_db add column if not exists due_at date;        -- 일반: 공사 끝나는 날
notify pgrst, 'reload schema';
select 'ok' as result;
