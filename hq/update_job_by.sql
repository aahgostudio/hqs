-- 1215 누가 올린 일정인지 기록 + 대표님 확인 (하진 실장이 올린 일정 구분)
alter table public.jobs add column if not exists created_by text;
alter table public.jobs add column if not exists owner_ok_at timestamptz;
notify pgrst, 'reload schema';
select 'ok · 일정 등록자' as result;
