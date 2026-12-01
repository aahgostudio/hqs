-- 1201g 직원 일당을 대표님 전용 표로 옮기기 전 점검 — 읽기만 함 · 결과 표 캡처해서 클로에게
select p.proname as "함수",
       (length(pg_get_functiondef(p.oid)) - length(replace(pg_get_functiondef(p.oid), 'pay_amount', ''))) / length('pay_amount') as "일당 쓰는 곳",
       (length(pg_get_functiondef(p.oid)) - length(replace(pg_get_functiondef(p.oid), 'extra_amount', ''))) / length('extra_amount') as "추가금 쓰는 곳"
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prokind = 'f'
  and (pg_get_functiondef(p.oid) ilike '%pay_amount%' or pg_get_functiondef(p.oid) ilike '%extra_amount%')
order by 1;
