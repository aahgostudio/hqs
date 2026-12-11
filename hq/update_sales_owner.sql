-- 1212 영업 DB: 올린 사람 + 보관(숨김) · 지금 있는 곳은 전부 보관함으로 (지우지 않음 · 되돌리기 가능)
alter table public.sales_db add column if not exists added_by text;
alter table public.sales_db add column if not exists archived_at timestamptz;
update public.sales_db set archived_at = now() where archived_at is null;
notify pgrst, 'reload schema';
select count(*) as archived from public.sales_db where archived_at is not null;
