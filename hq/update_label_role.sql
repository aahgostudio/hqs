-- 1201f 다녀온 현장(실적 기록) — 배정에 실장님 역할 칸 (팀장 / 교육 동행) · 편집창 비우고 붙여넣기
alter table public.assignments add column if not exists role text;
alter table public.assignments drop constraint if exists assignments_role_check;
alter table public.assignments add constraint assignments_role_check check (role is null or role in ('lead','edu'));
notify pgrst, 'reload schema';
select 'ok' as result;
