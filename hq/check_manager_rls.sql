-- 1201 관리자(manager) 계정 열기 전 점검 — 읽기만 함(아무것도 안 바꿈) · 편집창 비우고 붙여넣기 → 결과 표 캡처해서 클로에게
select c.relname as "표",
       c.relrowsecurity as "잠금",
       coalesce(string_agg(p.polname || ' → ' || coalesce(pg_get_expr(p.polqual, p.polrelid), '(조건 없음)'), ' | ' order by p.polname), '정책 없음') as "누가 볼 수 있나"
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_policy p on p.polrelid = c.oid
where n.nspname = 'public' and c.relkind = 'r'
group by c.relname, c.relrowsecurity
union all
select '★ is_admin()', null, pg_get_functiondef('public.is_admin'::regproc)
order by 1;
