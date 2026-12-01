-- 1201 지급 방식에 '월정액 (지출증빙)' 추가 — 편집창 비우고 붙여넣기
alter table public.staff drop constraint if exists staff_pay_type_check;
alter table public.staff add constraint staff_pay_type_check
  check (pay_type in ('none','freelance33','daily','salary','contract','fixed'));
notify pgrst, 'reload schema';
select 'ok' as result;
