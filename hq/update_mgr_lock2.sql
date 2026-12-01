-- 1201h 관리자 잠금 2단계 · 편집창 비우고 붙여넣기
-- ① 부동산 계약(deals): 대표님만
-- ② 운영비(expenses)·외주 지급(purchases): 관리자는 넣기 + 자기가 넣은 것만 보기/고치기 · 전체·합계는 대표님만
drop policy if exists "admin_all" on public.deals;
drop policy if exists "owner_all" on public.deals;
create policy "owner_all" on public.deals for all to authenticated using (public.is_owner()) with check (public.is_owner());

do $$ declare t text; begin
  foreach t in array array['expenses','purchases'] loop
    execute format('alter table public.%I add column if not exists created_by uuid default auth.uid()', t);
    execute format('drop policy if exists "admin_all" on public.%I', t);
    execute format('drop policy if exists "owner_all" on public.%I', t);
    execute format('drop policy if exists "mgr_own" on public.%I', t);
    execute format('create policy "owner_all" on public.%I for all to authenticated using (public.is_owner()) with check (public.is_owner())', t);
    execute format('create policy "mgr_own" on public.%I for all to authenticated using (public.is_admin() and created_by = auth.uid()) with check (public.is_admin() and created_by = auth.uid())', t);
  end loop;
end $$;
notify pgrst, 'reload schema';

select c.relname as "표", string_agg(p.polname, ' · ' order by p.polname) as "정책"
from pg_policy p join pg_class c on c.oid = p.polrelid
where c.relname in ('deals','expenses','purchases') group by c.relname;
