-- 1215 자료 파일 보관함 (잠긴 보관함 · 관리자로 로그인한 사람만 열기·올리기)
insert into storage.buckets (id, name, public, file_size_limit)
values ('docs', 'docs', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;
drop policy if exists "docs_admin_read" on storage.objects;
create policy "docs_admin_read" on storage.objects for select to authenticated
  using (bucket_id = 'docs' and public.is_admin());
drop policy if exists "docs_admin_upload" on storage.objects;
create policy "docs_admin_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'docs' and public.is_admin());
drop policy if exists "docs_admin_delete" on storage.objects;
create policy "docs_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'docs' and public.is_admin());
select 'ok · 자료 보관함' as result, (select count(*) from storage.buckets where id = 'docs') as 보관함;
