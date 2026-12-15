-- 1215 협업 요청·완료 공유에 파일 첨부 (파일은 잠긴 보관함 docs에, 여기엔 목록만)
alter table public.collab_req add column if not exists files jsonb;
alter table public.collab_req add column if not exists done_files jsonb;
notify pgrst, 'reload schema';
select 'ok · 협업 파일' as result;
