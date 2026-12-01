-- 1201 관리자 계정 열기 전 잠금 1단계 · 편집창 비우고 붙여넣기
-- ① admins: 관리자는 읽기만 (지금은 관리자가 자기 칸을 '대표'로 바꿀 수 있음) → 바꾸기는 대표님만
-- ② settings: 관리자는 읽기 + 강의 준비·대화 아이콘·사무실 위치·퇴사 표시만 저장 → 계좌·월정액·정산 설정 등은 대표님만
drop policy if exists "admin_all"   on public.admins;
drop policy if exists "admin_read"  on public.admins;
drop policy if exists "owner_all"   on public.admins;
create policy "admin_read" on public.admins for select to authenticated using (public.is_admin());
create policy "owner_all"  on public.admins for all    to authenticated using (public.is_owner()) with check (public.is_owner());

drop policy if exists "admin_all"  on public.settings;
drop policy if exists "admin_read" on public.settings;
drop policy if exists "owner_all"  on public.settings;
drop policy if exists "mgr_keys"   on public.settings;
create policy "admin_read" on public.settings for select to authenticated using (public.is_admin());
create policy "owner_all"  on public.settings for all    to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "mgr_keys"   on public.settings for all    to authenticated
  using      (public.is_admin() and key in ('lecture_plan','chat_icons','office_loc','staff_left'))
  with check (public.is_admin() and key in ('lecture_plan','chat_icons','office_loc','staff_left'));
notify pgrst, 'reload schema';

select c.relname as "표", string_agg(p.polname, ' · ' order by p.polname) as "정책"
from pg_policy p join pg_class c on c.oid = p.polrelid
where c.relname in ('admins','settings') group by c.relname;
