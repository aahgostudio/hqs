-- 1205zl 김하진 · 신봉진 직급을 '실장'으로 (단가 레벨은 그대로 · 앱이 다시 '팀장'으로 덮어쓰지 않게 고침)
update public.staff set role = '실장' where name in ('김하진', '신봉진');
select name, role from public.staff where name in ('김하진', '신봉진');
