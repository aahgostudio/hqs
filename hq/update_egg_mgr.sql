-- 1205zc 에그홈케어 준비 프로세스: 관리자(하진 실장)도 저장할 수 있게 (egg_steps 키 추가)
drop policy if exists "mgr_keys" on public.settings;
create policy "mgr_keys" on public.settings for all to authenticated
  using      (public.is_admin() and key in ('lecture_plan','chat_icons','office_loc','staff_left','egg_steps'))
  with check (public.is_admin() and key in ('lecture_plan','chat_icons','office_loc','staff_left','egg_steps'));
notify pgrst, 'reload schema';
select 'ok' as result;
